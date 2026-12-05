package org.idempiere.demo;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class InvoiceLookup {
    private final Connection conn;
    public InvoiceLookup(Connection conn) { this.conn = conn; }

    public String grandTotalOf(String documentNo) throws SQLException {
        Statement st = conn.createStatement();
        ResultSet rs = st.executeQuery("SELECT GrandTotal FROM C_Invoice WHERE DocumentNo = '" + documentNo + "'");
        return rs.next() ? rs.getString(1) : "";
    }
}
