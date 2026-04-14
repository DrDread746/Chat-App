package com.securechat.controller;

import com.securechat.dto.ChatMessage;
import com.securechat.service.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
@CrossOrigin(origins = "http://localhost:5173")
public class MessageController {
    
    @Autowired
    private MessageService messageService;
    
    @GetMapping("/history/{otherUser}")
    public ResponseEntity<List<ChatMessage>> getChatHistory(
            @PathVariable String otherUser,
            Authentication authentication) {
        String currentUser = authentication.getName();
        List<ChatMessage> messages = messageService.getConversation(currentUser, otherUser);
        return ResponseEntity.ok(messages);
    }
}
