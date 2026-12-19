package io.github.trialiya.kb.model.chat.dto;

/** One-use token, with the target id kept exact in JavaScript. */
public record DeleteConfirmationPayload(String token, String id, String title) {}
