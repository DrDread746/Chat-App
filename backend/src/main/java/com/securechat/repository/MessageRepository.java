package com.securechat.repository;

import com.securechat.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {
    
    List<Message> findBySenderUsernameAndReceiverUsernameOrderByCreatedAtAsc(String sender, String receiver);
    
    List<Message> findBySenderUsernameAndReceiverUsernameOrReceiverUsernameAndSenderUsernameOrderByCreatedAtAsc(
            String sender1, String receiver1, String sender2, String receiver2);
    
    List<Message> findBySenderUsernameOrReceiverUsernameOrderByCreatedAtDesc(String sender, String receiver);
}
