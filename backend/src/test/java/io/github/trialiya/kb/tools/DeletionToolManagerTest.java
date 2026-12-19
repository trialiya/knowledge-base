package io.github.trialiya.kb.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.anyLong;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import io.github.trialiya.kb.functions.DocumentFunction;
import io.github.trialiya.kb.model.chat.dto.ChatEventType;
import io.github.trialiya.kb.model.chat.dto.DeleteConfirmationPayload;
import io.github.trialiya.kb.model.doc.dto.DocumentNode;
import io.github.trialiya.kb.service.chat.context.AttachmentService;
import io.github.trialiya.kb.service.chat.event.ChatEventService;
import io.github.trialiya.kb.service.document.DocumentService;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.model.tool.ToolCallConfirmationPolicy;
import org.springframework.ai.model.tool.ToolCallingChatOptions;
import org.springframework.ai.model.tool.ToolCallingManager;
import org.springframework.ai.support.ToolCallbacks;

class DeletionToolManagerTest {
    @ParameterizedTest
    @ValueSource(strings = {"allow", "deny", "stop", "batch", "system"})
    void springChecksBeforeExecutingAndConsumesOnce(String choice) {
        var gate = new DeleteConfirmation("chat", "run");
        var docs = mock(DocumentService.class);
        var node = mock(DocumentNode.class);
        when(node.system()).thenReturn("system".equals(choice));
        when(node.title()).thenReturn("Target");
        when(docs.getById(42L)).thenReturn(node);
        var events = mock(ChatEventService.class);
        doAnswer(invocation -> {
                    DeleteConfirmationPayload question = invocation.getArgument(4);
                    assertThat(question.id()).isEqualTo("42");
                    assertThat(question.title()).isEqualTo("Target");
                    verify(docs, never()).delete(anyLong());
                    assertThat(gate.decide("stale", true)).isFalse();
                    if ("stop".equals(choice)) gate.cancel();
                    else
                        assertThat(gate.decide(question.token(), "allow".equals(choice)))
                                .isTrue();
                    assertThat(gate.decide(question.token(), true)).isFalse();
                    return null;
                })
                .when(events)
                .publish(
                        eq("chat"),
                        eq(ChatEventType.DELETE_CONFIRMATION),
                        eq("run"),
                        isNull(),
                        any(DeleteConfirmationPayload.class));

        var functions = new DocumentFunction(docs, mock(AttachmentService.class), mock(EarlierToolResults.class));
        var callback = Arrays.stream(ToolCallbacks.from(functions))
                .filter(tool -> "deleteDocument".equals(tool.getToolDefinition().name()))
                .findFirst()
                .orElseThrow();
        var options = ToolCallingChatOptions.builder()
                .toolCallbacks(List.of(new RecordingToolCallback(callback)))
                .toolContext(Map.of(DeleteConfirmation.KEY, gate))
                .build();
        var call = new AssistantMessage.ToolCall("call", "function", "deleteDocument", "{\"id\":42}");
        var calls = "batch".equals(choice)
                ? List.of(call, new AssistantMessage.ToolCall("other", "function", "deleteDocument", "{\"id\":43}"))
                : List.of(call);
        var message = AssistantMessage.builder().content("").toolCalls(calls).build();
        var manager = new DeletionToolManager(
                ToolCallingManager.builder()
                        .toolCallConfirmationPolicy(ToolCallConfirmationPolicy.fromToolMetadata())
                        .build(),
                docs,
                events);
        manager.executeToolCalls(new Prompt("delete", options), new ChatResponse(List.of(new Generation(message))));
        verify(events, times("batch".equals(choice) || "system".equals(choice) ? 0 : 1))
                .publish(
                        eq("chat"),
                        eq(ChatEventType.DELETE_CONFIRMATION),
                        eq("run"),
                        isNull(),
                        any(DeleteConfirmationPayload.class));
        verify(docs, times("allow".equals(choice) ? 1 : 0)).delete(42L);
        assertThat(gate.consume(42L)).isFalse();
    }
}
