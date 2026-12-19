package io.github.trialiya.kb.tools;

import static io.github.trialiya.kb.model.chat.dto.ChatEventType.DELETE_CONFIRMATION;

import io.github.trialiya.kb.service.chat.event.ChatEventService;
import io.github.trialiya.kb.service.document.DocumentService;
import java.util.List;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.model.tool.ToolCallConfirmationRequiredException;
import org.springframework.ai.model.tool.ToolCallDecision;
import org.springframework.ai.model.tool.ToolCallDecisions;
import org.springframework.ai.model.tool.ToolCallingChatOptions;
import org.springframework.ai.model.tool.ToolCallingManager;
import org.springframework.ai.model.tool.ToolExecutionResult;
import org.springframework.ai.tool.definition.ToolDefinition;
import tools.jackson.databind.json.JsonMapper;

/** Keep the original advisor loop and its memory intact while waiting for the chat owner. */
public record DeletionToolManager(ToolCallingManager delegate, DocumentService documents, ChatEventService events)
        implements ToolCallingManager {
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @Override
    public List<ToolDefinition> resolveToolDefinitions(ToolCallingChatOptions options) {
        return delegate.resolveToolDefinitions(options);
    }

    @Override
    public ToolExecutionResult executeToolCalls(Prompt prompt, ChatResponse response) {
        try {
            return delegate.executeToolCalls(prompt, response);
        } catch (ToolCallConfirmationRequiredException required) {
            if (response.getResult() == null) throw required;
            var message = response.getResult().getOutput();
            var calls = message.getToolCalls();
            var keys = ToolCallDecisions.toolCallKeys(message);
            if (!(prompt.getOptions() instanceof ToolCallingChatOptions options)
                    || options.getToolContext() == null
                    || !(options.getToolContext().get(DeleteConfirmation.KEY) instanceof DeleteConfirmation gate)
                    || calls.stream().noneMatch(call -> "deleteDocument".equals(call.name()))) throw required;

            // Spring requires a decision for every call. A sibling write could move a subtree
            // into the approved folder before deletion, so only accept standalone deletes.
            if (calls.size() != 1) {
                return delegate.executeToolCalls(
                        prompt,
                        response,
                        new ToolCallDecisions(keys.stream()
                                .map(key ->
                                        ToolCallDecision.deny(key, "Вызови удаление отдельно от других инструментов."))
                                .toList()));
            }
            String key = keys.getFirst();
            try {
                var decision = decide(gate, key, calls.getFirst().arguments());
                return delegate.executeToolCalls(prompt, response, ToolCallDecisions.of(decision));
            } finally {
                gate.clearApproval();
            }
        }
    }

    private ToolCallDecision decide(DeleteConfirmation gate, String key, String arguments) {
        long id;
        try {
            id = Long.parseLong(JSON.readTree(arguments).path("id").asString(""));
        } catch (tools.jackson.core.JacksonException | NumberFormatException e) {
            return ToolCallDecision.deny(key, "Укажи числовой id документа.");
        }
        var node = documents.getById(id);
        if (node == null || node.system()) return ToolCallDecision.deny(key, "Документ не найден или системный.");
        try {
            boolean allow = gate.ask(
                    id,
                    node.title(),
                    question -> events.publish(gate.conversationId, DELETE_CONFIRMATION, gate.runId, null, question));
            return allow
                    ? ToolCallDecision.allow(key)
                    : ToolCallDecision.deny(key, "Удаление не подтверждено. Не повторяй запрос.");
        } finally {
            events.publish(gate.conversationId, DELETE_CONFIRMATION, gate.runId, null, null);
        }
    }
}
