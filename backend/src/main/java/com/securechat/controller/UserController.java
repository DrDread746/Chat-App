package com.securechat.controller;

import com.securechat.config.ChatWebSocketHandler;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {
    
    @Autowired
    private ChatWebSocketHandler chatWebSocketHandler;
    
    @GetMapping("/online")
    public ResponseEntity<List<UserStatus>> getOnlineUsers() {
        List<UserStatus> users = chatWebSocketHandler.getActiveUsers().stream()
                .map(username -> new UserStatus(username, "online"))
                .collect(Collectors.toList());
        return ResponseEntity.ok(users);
    }
    
    public record UserStatus(String username, String status) {}
}
