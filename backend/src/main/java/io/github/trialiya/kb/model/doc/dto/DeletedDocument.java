package io.github.trialiya.kb.model.doc.dto;

import io.github.trialiya.kb.model.tool.ToolCallResultMetaProvider;
import java.util.Map;

/** The tree refreshes only after a successful deletion. */
public record DeletedDocument(long deletedId) implements ToolCallResultMetaProvider {
    @Override
    public Map<String, Object> getResultMeta() {
        return Map.of("id", deletedId);
    }
}
