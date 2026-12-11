function CoffeeCard({ coffee, quantity, increaseQuantity, decreaseQuantity, removeItem }) {
  if (!coffee) return null

  return (
    <div className="coffee-card">
      <h2>{coffee.name}</h2>
      <p>{coffee.category}</p>
      <p className="price">${coffee.price.toFixed(2)}</p>

      <div className="quantity-controls">
        <button
          onClick={decreaseQuantity}
          disabled={quantity === 0}
        >
          −
        </button>

        <span>{quantity}</span>

        <button onClick={increaseQuantity}>+</button>
      </div>

      <p className="subtotal">
        Subtotal: ${(coffee.price * quantity).toFixed(2)}
      </p>

      <button
        className="remove-button"
        onClick={removeItem}
        disabled={quantity === 0}
      >
        Remove Item
      </button>
    </div>
  )
}

export default CoffeeCard