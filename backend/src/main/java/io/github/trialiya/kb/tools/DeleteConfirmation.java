package io.github.trialiya.kb.tools;

import io.github.trialiya.kb.model.chat.dto.DeleteConfirmationPayload;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Consumer;
import org.jspecify.annotations.Nullable;

/** One outstanding question per run. Only the exact id shown to the owner can be consumed. */
public final class DeleteConfirmation {
    final String conversationId;
    final String runId;

    public DeleteConfirmation(String conversationId, String runId) {
        this.conversationId = conversationId;
        this.runId = runId;
    }

    public static final String KEY = "documentDeleteConfirmation";

    private record Pending(String token, CompletableFuture<Boolean> answer) {}

    private final AtomicReference<@Nullable Pending> pending = new AtomicReference<>();
    private volatile boolean cancelled;
    private final AtomicReference<@Nullable Long> approved = new AtomicReference<>();

    public boolean ask(long id, String title, Consumer<DeleteConfirmationPayload> show) {
        var request = new Pending(UUID.randomUUID().toString(), new CompletableFuture<>());
        if (!pending.compareAndSet(null, request)) return false;
        try {
            if (cancelled) return false;
            show.accept(new DeleteConfirmationPayload(request.token(), Long.toString(id), title));
            if (!request.answer().completeOnTimeout(false, 2, TimeUnit.MINUTES).get() || cancelled) return false;
            approved.set(id);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (java.util.concurrent.ExecutionException e) {
            throw new IllegalStateException(e);
        } finally {
            pending.compareAndSet(request, null);
        }
    }

    public boolean decide(String token, boolean allow) {
        var request = pending.get();
        return !cancelled
                && request != null
                && request.token().equals(token)
                && request.answer().complete(allow);
    }

    public void cancel() {
        cancelled = true;
        var request = pending.get();
        if (request != null) request.answer().complete(false);
    }

    void clearApproval() {
        approved.set(null);
    }

    public boolean consume(long id) {
        return Long.valueOf(id).equals(approved.getAndSet(null)) && !cancelled;
    }
}
