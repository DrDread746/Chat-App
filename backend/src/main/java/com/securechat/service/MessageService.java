package com.securechat.service;

import com.securechat.dto.ChatMessage;
import com.securechat.entity.Message;
import com.securechat.repository.MessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class MessageService {
    
    @Autowired
    private MessageRepository messageRepository;
    
    public void saveMessage(ChatMessage chatMessage) {
        Message message = Message.builder()
                .senderUsername(chatMessage.getSender())
                .receiverUsername(chatMessage.getReceiver())
                .content(chatMessage.getContent())
                .build();
        messageRepository.save(message);
    }
    
    public List<ChatMessage> getConversation(String user1, String user2) {
        List<Message> messages = messageRepository
                .findBySenderUsernameAndReceiverUsernameOrReceiverUsernameAndSenderUsernameOrderByCreatedAtAsc(
                        user1, user2, user1, user2);
        
        return messages.stream()
                .map(this::convertToChatMessage)
                .collect(Collectors.toList());
    }
    
    private ChatMessage convertToChatMessage(Message message) {
        return ChatMessage.builder()
                .sender(message.getSenderUsername())
                .receiver(message.getReceiverUsername())
                .content(message.getContent())
                .timestamp(message.getCreatedAt().toString())
                .type(ChatMessage.MessageType.CHAT)
                .build();
    }
}
