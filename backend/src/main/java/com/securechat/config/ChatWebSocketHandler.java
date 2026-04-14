package com.securechat.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.securechat.dto.ChatMessage;
import com.securechat.security.JwtUtils;
import com.securechat.service.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {
    
    @Autowired
    private JwtUtils jwtUtils;
    
    @Autowired
    private ObjectMapper objectMapper;
    
    @Autowired
    private MessageService messageService;
    
    // Store sessions by username
    private final Map<String, WebSocketSession> userSessions = new ConcurrentHashMap<>();
    
    // Store active users
    private final Set<String> activeUsers = new CopyOnWriteArraySet<>();
    
    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String username = getUsernameFromSession(session);
        if (username != null) {
            userSessions.put(username, session);
            activeUsers.add(username);
            broadcastActiveUsers();
            System.out.println("User connected: " + username);
        }
    }
    
    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String username = getUsernameFromSession(session);
        if (username != null) {
            userSessions.remove(username);
            activeUsers.remove(username);
            broadcastActiveUsers();
            System.out.println("User disconnected: " + username);
        }
    }
    
    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        ChatMessage chatMessage = objectMapper.readValue(payload, ChatMessage.class);
        
        String sender = getUsernameFromSession(session);
        if (sender == null) return;
        
        chatMessage.setSender(sender);
        chatMessage.setTimestamp(java.time.LocalDateTime.now().toString());
        
        switch (chatMessage.getType()) {
            case CHAT:
                handleChatMessage(chatMessage);
                break;
            case TYPING:
                handleTypingIndicator(chatMessage);
                break;
            default:
                break;
        }
    }
    
    private void handleChatMessage(ChatMessage message) throws IOException {
        // Persist message to database
        messageService.saveMessage(message);
        
        String receiver = message.getReceiver();
        WebSocketSession receiverSession = userSessions.get(receiver);
        
        // Send to receiver if online
        if (receiverSession != null && receiverSession.isOpen()) {
            receiverSession.sendMessage(new TextMessage(objectMapper.writeValueAsString(message)));
        }
        
        // Send confirmation back to sender
        WebSocketSession senderSession = userSessions.get(message.getSender());
        if (senderSession != null && senderSession.isOpen()) {
            senderSession.sendMessage(new TextMessage(objectMapper.writeValueAsString(message)));
        }
    }
    
    private void handleTypingIndicator(ChatMessage message) throws IOException {
        String receiver = message.getReceiver();
        WebSocketSession receiverSession = userSessions.get(receiver);
        
        if (receiverSession != null && receiverSession.isOpen()) {
            receiverSession.sendMessage(new TextMessage(objectMapper.writeValueAsString(message)));
        }
    }
    
    private void broadcastActiveUsers() throws IOException {
        ChatMessage statusMessage = ChatMessage.builder()
                .type(ChatMessage.MessageType.JOIN)
                .content(String.join(",", activeUsers))
                .build();
        
        String messageJson = objectMapper.writeValueAsString(statusMessage);
        
        for (WebSocketSession session : userSessions.values()) {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(messageJson));
            }
        }
    }
    
    private String getUsernameFromSession(WebSocketSession session) {
        // Extract token from query parameters
        String query = session.getUri().getQuery();
        if (query != null && query.contains("token=")) {
            String token = query.split("token=")[1].split("&")[0];
            try {
                if (jwtUtils.validateJwtToken(token)) {
                    return jwtUtils.getUsernameFromJwtToken(token);
                }
            } catch (Exception e) {
                System.err.println("Invalid token: " + e.getMessage());
            }
        }
        return null;
    }
    
    public Set<String> getActiveUsers() {
        return activeUsers;
    }
}
