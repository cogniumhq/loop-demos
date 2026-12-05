package org.idempiere.demo;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class InvoiceLookup {
    private final Connection conn;
    public InvoiceLookup(Connection conn) { this.conn = conn; }

    public String grandTotalOf(String documentNo) throws SQLException {
        if (documentNo == null || documentNo.isBlank()) {
            return "";
        }
        PreparedStatement ps = conn.prepareStatement("SELECT GrandTotal FROM C_Invoice WHERE DocumentNo = ?");
        ps.setString(1, documentNo);
        ResultSet rs = ps.executeQuery();
        return rs.next() ? rs.getString(1) : "";
    }
}
