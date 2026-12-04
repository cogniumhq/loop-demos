package com.example.orders;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final Connection connection;

    public OrderController(Connection connection) {
        this.connection = connection;
    }

    @GetMapping
    public ResponseEntity<String> find(@RequestParam(required = false) String customer) throws SQLException {
        if (customer == null || customer.isBlank()) {
            return ResponseEntity.badRequest().body("missing customer");
        }
        PreparedStatement ps = connection.prepareStatement("SELECT * FROM orders WHERE customer = ?");
        ps.setString(1, customer);
        ResultSet rs = ps.executeQuery();
        return ResponseEntity.ok(rs.next() ? "found" : "none");
    }
}
