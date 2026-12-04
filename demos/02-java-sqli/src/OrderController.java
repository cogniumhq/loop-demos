package com.example.orders;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final Connection connection;

    public OrderController(Connection connection) {
        this.connection = connection;
    }

    @GetMapping
    public String find(@RequestParam String customer) throws SQLException {
        Statement st = connection.createStatement();
        ResultSet rs = st.executeQuery("SELECT * FROM orders WHERE customer = '" + customer + "'");
        return rs.next() ? "found" : "none";
    }
}
