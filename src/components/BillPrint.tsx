import React from "react"

export interface BillItem {
  name: string
  qty: number
  price: number
}

interface BillProps {
  orderId: string
  items: BillItem[]
  total: number
  tableNumber?: string
  orderType?: string
}

export const BillPrint = React.forwardRef<HTMLDivElement, BillProps>(
  ({ orderId, items, total, tableNumber, orderType }, ref) => (
    <div ref={ref} style={{ width: "250px", fontFamily: "monospace" }}>
      <h3 style={{ textAlign: "center", marginBottom: "10px" }}>🍔 FOOD ZOAI</h3>
      <p style={{ textAlign: "center", marginBottom: "10px" }}>Order No: {orderId}</p>
      {tableNumber && <p style={{ textAlign: "center" }}>Table: {tableNumber}</p>}
      {orderType && <p style={{ textAlign: "center" }}>{orderType.toUpperCase()}</p>}
      <hr />
      <table style={{ width: "100%", fontSize: "14px", marginTop: "10px" }}>
        <thead>
          <tr>
            <th align="left">Item</th>
            <th>Qty</th>
            <th align="right">Amt</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={idx}>
              <td>{item.name}</td>
              <td align="center">{item.qty}</td>
              <td align="right">₹{(item.price * item.qty).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <hr />
      <p style={{ textAlign: "right", marginTop: "10px" }}>
        <strong>Total: ₹{total.toFixed(2)}</strong>
      </p>
      <p style={{ textAlign: "center", marginTop: "15px", fontSize: "12px" }}>Thank you! Visit Again 🙏</p>
    </div>
  ),
)
