function OrderSummary({
  items = [],
  totalQuantity = 0,
  subtotalPrice = 0,
  taxAmount = 0,
  totalPrice = 0,
  clearOrder,
  placeOrder
}) {
  return (
    <div className="order-summary">
      <div className="summary-icon">
        ☕
      </div>

      <h2>Order Summary</h2>

      <p className="summary-subtitle">
        Your perfect coffee experience
      </p>

      {items.length > 0 && (
        <div className="receipt-items">
          <h3>Your Selected Coffees</h3>

          {items.map(item => (
            <div
              className="receipt-item"
              key={item.id}
            >
              <div className="receipt-details">
                <strong>
                  {item.name}
                </strong>

                <span>
                  {item.quantity} × ${item.price.toFixed(2)}
                </span>
              </div>

              <strong className="receipt-price">
                ${(item.price * item.quantity).toFixed(2)}
              </strong>
            </div>
          ))}
        </div>
      )}

      <div className="summary-row">
        <span>Subtotal Quantity</span>

        <strong>
          {totalQuantity}
        </strong>
      </div>

      <div className="summary-row">
        <span>Subtotal Price</span>

        <strong>
          ${subtotalPrice.toFixed(2)}
        </strong>
      </div>

      <div className="summary-row summary-tax">
        <span>HST (13%)</span>

        <strong>
          ${taxAmount.toFixed(2)}
        </strong>
      </div>

      <div className="summary-row summary-total">
        <span>Grand Total</span>

        <strong>
          ${totalPrice.toFixed(2)}
        </strong>
      </div>

      {totalQuantity === 0 && (
        <p className="empty-order">
          Your order is empty. Let's brew something!
        </p>
      )}

      <div className="order-actions">
        <button
          type="button"
          className="clear-order"
          onClick={clearOrder}
          disabled={totalQuantity === 0}
        >
          Clear Order
        </button>

        <button
          type="button"
          className="place-order"
          onClick={placeOrder}
          disabled={totalQuantity === 0}
        >
          Place Order
        </button>
      </div>

      <p className="summary-footer">
        Freshly brewed. Perfectly yours.
      </p>
    </div>
  )
}

export default OrderSummary