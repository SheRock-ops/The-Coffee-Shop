import { useState, useEffect } from 'react'
import { flushSync } from 'react-dom'
import { createPortal } from 'react-dom'
import CoffeeCard from './CoffeeCard'
import OrderSummary from './OrderSummary'

function CoffeeList({ coffees }) {
  const [items, setItems] = useState(() => {
    let savedQuantities = {}

    try {
      const savedOrder = localStorage.getItem('coffeeShopOrder')

      if (savedOrder) {
        savedQuantities = JSON.parse(savedOrder) || {}
      }
    } catch {
      savedQuantities = {}
    }

    return coffees.map(coffee => ({
      ...coffee,
      quantity: Number.isSafeInteger(savedQuantities[coffee.id])
        ? Math.max(0, savedQuantities[coffee.id])
        : 0
    }))
  })

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [confirmedOrder, setConfirmedOrder] = useState(null)
  const [printOrder, setPrintOrder] = useState(null)

  useEffect(() => {
    const clearPrint = () => setPrintOrder(null)
    window.addEventListener('afterprint', clearPrint)
    return () => window.removeEventListener('afterprint', clearPrint)
  }, [])

  function printReceipt(order) {
    flushSync(() => setPrintOrder(order))
    window.print()
  }

  const [orderHistory, setOrderHistory] = useState(() => {
    try {
      const savedHistory = JSON.parse(
        localStorage.getItem('coffeeShopHistory') || '[]'
      )

      return Array.isArray(savedHistory)
        ? savedHistory
        : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    const quantities = Object.fromEntries(
      items.map(item => [
        item.id,
        item.quantity
      ])
    )

    try {
      localStorage.setItem(
        'coffeeShopOrder',
        JSON.stringify(quantities)
      )
    } catch (error) {
      console.error('Unable to save coffee order:', error)
    }
  }, [items])

  useEffect(() => {
    try {
      localStorage.setItem(
        'coffeeShopHistory',
        JSON.stringify(orderHistory)
      )
    } catch (error) {
      console.error('Unable to save order history:', error)
    }
  }, [orderHistory])

  function increaseQuantity(id) {
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === id
          ? {
              ...item,
              quantity: item.quantity + 1
            }
          : item
      )
    )
  }

  function decreaseQuantity(id) {
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === id
          ? {
              ...item,
              quantity: Math.max(0, item.quantity - 1)
            }
          : item
      )
    )
  }

  function removeItem(id) {
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === id
          ? {
              ...item,
              quantity: 0
            }
          : item
      )
    )
  }

  function clearOrder() {
    setItems(prevItems =>
      prevItems.map(item => ({
        ...item,
        quantity: 0
      }))
    )
  }

  const selectedItems = items.filter(
    item => item.quantity > 0
  )

  const totalQuantity = items.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const subtotalCents = items.reduce(
    (total, item) =>
      total + Math.round(item.price * 100) * item.quantity,
    0
  )

  const taxCents = Math.round(subtotalCents * 0.13)

  const subtotalPrice = subtotalCents / 100
  const taxAmount = taxCents / 100
  const totalPrice = (subtotalCents + taxCents) / 100

  const categories = [
    'All',
    ...new Set(items.map(item => item.category))
  ]

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase().trim())

    const matchesCategory =
      selectedCategory === 'All' ||
      item.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  const completedOrders = orderHistory.length

  const totalCoffeesSold = orderHistory.reduce(
    (total, order) => total + order.totalQuantity,
    0
  )

  const totalSales = orderHistory.reduce(
    (total, order) =>
      total + Math.round(order.subtotalPrice * 100),
    0
  ) / 100

  const totalTaxCollected = orderHistory.reduce(
    (total, order) =>
      total + Math.round(order.taxAmount * 100),
    0
  ) / 100

  const totalRevenue = orderHistory.reduce(
    (total, order) =>
      total + Math.round(order.totalPrice * 100),
    0
  ) / 100

  const productTotals = new Map(
    coffees.map(coffee => [coffee.id, {
      id: coffee.id,
      name: coffee.name,
      quantity: 0,
      salesCents: 0
    }])
  )

  orderHistory.forEach(order => {
    order.items.forEach(item => {
      const product = productTotals.get(item.id) || {
        id: item.id,
        name: item.name,
        quantity: 0,
        salesCents: 0
      }

      product.quantity += item.quantity
      product.salesCents += Math.round(item.price * 100) * item.quantity
      productTotals.set(item.id, product)
    })
  })

  const rankedProducts = [...productTotals.values()].sort(
    (a, b) => b.quantity - a.quantity ||
      b.salesCents - a.salesCents || a.name.localeCompare(b.name)
  )

  const bestSeller = rankedProducts.find(product => product.quantity > 0)
  const maxQuantity = bestSeller?.quantity || 1
  const averageOrderValue = completedOrders ? totalSales / completedOrders : 0
  const averageCups = completedOrders ? totalCoffeesSold / completedOrders : 0

  function clearFilters() {
    setSearchTerm('')
    setSelectedCategory('All')
  }

  function placeOrder() {
    if (totalQuantity === 0) return

    const now = new Date()

    const newOrder = {
      orderNumber: `CF-${crypto.randomUUID().toUpperCase()}`,

      orderDate: now.toLocaleDateString('en-CA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),

      orderTime: now.toLocaleTimeString('en-CA', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),

      items: selectedItems.map(item => ({
        ...item
      })),

      totalQuantity,
      subtotalPrice,
      taxAmount,
      totalPrice
    }

    setConfirmedOrder(newOrder)

    setOrderHistory(prevOrders => [
      newOrder,
      ...prevOrders
    ])

    clearOrder()
  }

  function startNewOrder() {
    setConfirmedOrder(null)
    clearFilters()
  }

  function clearOrderHistory() {
    const confirmed = window.confirm(
      'Are you sure you want to delete all completed orders?'
    )

    if (confirmed) {
      setOrderHistory([])
    }
  }

  return (
    <>
      <div className="menu-filters">
        <input
          type="search"
          className="coffee-search"
          placeholder="Search your favourite coffee..."
          aria-label="Search coffee"
          value={searchTerm}
          onChange={event =>
            setSearchTerm(event.target.value)
          }
        />

        <div className="category-filters">
          {categories.map(category => (
            <button
              key={category}
              type="button"
              className={
                selectedCategory === category
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setSelectedCategory(category)
              }
              aria-pressed={
                selectedCategory === category
              }
            >
              {category}
            </button>
          ))}
        </div>

        <p className="results-count">
          Showing {filteredItems.length} of {items.length} coffee varieties
        </p>
      </div>

      <div className="coffee-list">
        {filteredItems.map(coffee => (
          <CoffeeCard
            key={coffee.id}
            coffee={coffee}
            quantity={coffee.quantity}
            increaseQuantity={() =>
              increaseQuantity(coffee.id)
            }
            decreaseQuantity={() =>
              decreaseQuantity(coffee.id)
            }
            removeItem={() =>
              removeItem(coffee.id)
            }
          />
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="no-results">
          <h3>No coffee found</h3>

          <p>
            Try searching for another delicious brew.
          </p>

          <button
            type="button"
            onClick={clearFilters}
          >
            Clear Filters
          </button>
        </div>
      )}

      <OrderSummary
        items={selectedItems}
        totalQuantity={totalQuantity}
        subtotalPrice={subtotalPrice}
        taxAmount={taxAmount}
        totalPrice={totalPrice}
        clearOrder={clearOrder}
        placeOrder={placeOrder}
      />

      <section className="sales-dashboard">
        <div className="sales-heading">
          <span className="sales-eyebrow">
            COFFEE SHOP ANALYTICS
          </span>

          <h2>Sales Dashboard</h2>

          <p>
            Every cup counts. Every sale matters.
          </p>
        </div>

        <div className="sales-grid">
          <div className="sales-card">
            <span className="sales-icon">🧾</span>

            <h3>Completed Orders</h3>

            <strong>{completedOrders}</strong>
          </div>

          <div className="sales-card">
            <span className="sales-icon">☕</span>

            <h3>Coffees Sold</h3>

            <strong>{totalCoffeesSold}</strong>
          </div>

          <div className="sales-card">
            <span className="sales-icon">💰</span>

            <h3>Subtotal Sales</h3>

            <strong>
              ${totalSales.toFixed(2)}
            </strong>
          </div>

          <div className="sales-card">
            <span className="sales-icon">📊</span>

            <h3>HST Collected</h3>

            <strong>
              ${totalTaxCollected.toFixed(2)}
            </strong>
          </div>
        </div>

        <div className="sales-revenue">
          <span>Total Sales Including HST</span>

          <strong>
            ${totalRevenue.toFixed(2)}
          </strong>

          <p>
            From every freshly brewed cup.
          </p>
        </div>

        <section className="product-analytics" aria-labelledby="analytics-title">
          <div className="sales-heading">
            <span className="sales-eyebrow">PRODUCT INTELLIGENCE</span>
            <h2 id="analytics-title">Coffee Sales Analytics</h2>
            <p>Discover what keeps your customers brewing.</p>
          </div>

          <div className="analytics-winner">
            <span aria-hidden="true">🏆</span>
            <h3>Best-Selling Coffee</h3>
            <strong>{bestSeller ? bestSeller.name : 'No sales yet'}</strong>
            <p>{bestSeller ? `${bestSeller.quantity} cups sold · $${(bestSeller.salesCents / 100).toFixed(2)} in sales` : 'Complete an order to discover your best seller.'}</p>
          </div>

          <div className="analytics-averages">
            <div className="sales-card">
              <h3>Average Order Value (before HST)</h3>
              <strong>${averageOrderValue.toFixed(2)}</strong>
            </div>
            <div className="sales-card">
              <h3>Average Cups per Order</h3>
              <strong>{averageCups.toFixed(1)}</strong>
            </div>
          </div>

          <div className="analytics-panel">
            <h3>Coffee Popularity</h3>
            {rankedProducts.map(product => (
              <div className="analytics-bar-row" key={product.id}>
                <div className="analytics-bar-label">
                  <span>{product.name}</span>
                  <strong>{product.quantity} sold</strong>
                </div>
                <div className="analytics-track" aria-hidden="true">
                  <div className="analytics-fill" style={{ width: `${product.quantity / maxQuantity * 100}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="analytics-panel">
            <h3>Product Sales Ranking</h3>
            <div className="analytics-table-wrap">
              <table className="analytics-table">
                <thead>
                  <tr><th scope="col">Rank</th><th scope="col">Coffee</th><th scope="col">Sold</th><th scope="col">Sales before HST</th></tr>
                </thead>
                <tbody>
                  {rankedProducts.map((product, index) => (
                    <tr key={product.id}>
                      <td>{product.quantity > 0 ? index + 1 : '—'}</td>
                      <td>{product.name}</td>
                      <td>{product.quantity}</td>
                      <td>${(product.salesCents / 100).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div className="order-history">
          <div className="history-heading">
            <h3>Order History</h3>

            <button
              type="button"
              className="clear-history"
              onClick={clearOrderHistory}
              disabled={orderHistory.length === 0}
            >
              Clear History
            </button>
          </div>

          {orderHistory.length === 0 ? (
            <div className="history-empty">
              <span>☕</span>

              <h3>No completed orders yet</h3>

              <p>
                Your completed orders will appear here.
              </p>
            </div>
          ) : (
            orderHistory.map(order => (
              <details
                className="history-order"
                key={order.orderNumber}
              >
                <summary className="history-order-header">
                  <div className="history-order-info">
                    <strong title={order.orderNumber}>
                      #{order.orderNumber.slice(0, 11)}
                    </strong>

                    <span>
                      {order.orderDate} · {order.orderTime}
                    </span>

                    <span>
                      {order.totalQuantity} coffees
                    </span>
                  </div>

                  <div className="history-order-amount">
                    <strong>
                      ${order.totalPrice.toFixed(2)}
                    </strong>

                    <span className="history-status">
                      Completed
                    </span>

                    <span className="history-expand">
                      View Receipt ▾
                    </span>
                  </div>
                </summary>

                <div className="history-receipt">
                  <h4>Order Receipt</h4>

                  {order.items.map(item => (
                    <div
                      className="history-receipt-row"
                      key={item.id}
                    >
                      <span>
                        {item.name} × {item.quantity}
                      </span>

                      <strong>
                        ${(item.price * item.quantity).toFixed(2)}
                      </strong>
                    </div>
                  ))}

                  <div className="history-receipt-row">
                    <span>Subtotal Quantity</span>

                    <strong>
                      {order.totalQuantity}
                    </strong>
                  </div>

                  <div className="history-receipt-row">
                    <span>Subtotal Price</span>

                    <strong>
                      ${order.subtotalPrice.toFixed(2)}
                    </strong>
                  </div>

                  <div className="history-receipt-row">
                    <span>HST (13%)</span>

                    <strong>
                      ${order.taxAmount.toFixed(2)}
                    </strong>
                  </div>

                  <div className="history-receipt-total">
                    <span>Grand Total</span>

                    <strong>
                      ${order.totalPrice.toFixed(2)}
                    </strong>
                  </div>
                  <button type="button" className="print-receipt-button" onClick={() => printReceipt(order)}>
                    Print / Save as PDF
                  </button>
                </div>
              </details>
            ))
          )}
        </div>
      </section>

      {printOrder && createPortal(
        <article className="printable-receipt">
          <h1>THE COFFEE SHOP</h1>
          <p>Freshly brewed. Perfectly crafted.</p>
          <h2>Sales Receipt</h2>
          <p>Order #{printOrder.orderNumber.slice(0, 11)}</p>
          <p>{printOrder.orderDate} · {printOrder.orderTime}</p>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead>
            <tbody>
              {printOrder.items.map(item => (
                <tr key={item.id}>
                  <td>{item.name}</td><td>{item.quantity}</td>
                  <td>${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="print-receipt-row"><span>Total Quantity</span><strong>{printOrder.totalQuantity}</strong></div>
          <div className="print-receipt-row"><span>Subtotal</span><strong>${printOrder.subtotalPrice.toFixed(2)}</strong></div>
          <div className="print-receipt-row"><span>HST (13%)</span><strong>${printOrder.taxAmount.toFixed(2)}</strong></div>
          <div className="print-receipt-row print-grand-total"><span>Grand Total</span><strong>${printOrder.totalPrice.toFixed(2)}</strong></div>
          <p>Thank you for choosing us!</p>
          <p>Good coffee. Good mood. Great day!</p>
          <p>Simulated order — not proof of payment.</p>
        </article>, document.body
      )}

      {confirmedOrder && (
        <div className="confirmation-overlay">
          <div
            className="confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            onKeyDown={event => {
              if (event.key === 'Escape') {
                startNewOrder()
              }
            }}
          >
            <div className="confirmation-icon">
              ✓
            </div>

            <h2 id="confirmation-title">
              Order Confirmed!
            </h2>

            <p className="confirmation-subtitle">
              Thank you for choosing us.
            </p>

            <p className="confirmation-tagline">
              Happiness is brewing.
            </p>

            <div className="confirmation-info">
              <p>
                Order Number:

                <strong title={confirmedOrder.orderNumber}>
                  {' '}#{confirmedOrder.orderNumber.slice(0, 11)}
                </strong>
              </p>

              <p>
                Date: {confirmedOrder.orderDate}
              </p>

              <p>
                Time: {confirmedOrder.orderTime}
              </p>
            </div>

            <div className="confirmation-items">
              {confirmedOrder.items.map(item => (
                <div
                  className="confirmation-row"
                  key={item.id}
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>

                  <strong>
                    ${(item.price * item.quantity).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="confirmation-row">
              <span>Subtotal Quantity</span>

              <strong>
                {confirmedOrder.totalQuantity}
              </strong>
            </div>

            <div className="confirmation-row">
              <span>Subtotal Price</span>

              <strong>
                ${confirmedOrder.subtotalPrice.toFixed(2)}
              </strong>
            </div>

            <div className="confirmation-row">
              <span>HST (13%)</span>

              <strong>
                ${confirmedOrder.taxAmount.toFixed(2)}
              </strong>
            </div>

            <div className="confirmation-total">
              <span>Grand Total</span>

              <strong>
                ${confirmedOrder.totalPrice.toFixed(2)}
              </strong>
            </div>

            <button type="button" className="print-receipt-button" onClick={() => printReceipt(confirmedOrder)}>
              Print / Save as PDF
            </button>

            <button
              type="button"
              className="new-order-button"
              onClick={startNewOrder}
              autoFocus
            >
              Start New Order
            </button>

            <p className="confirmation-tagline">
              Good coffee. Good mood. Great day!
            </p>
          </div>
        </div>
      )}
    </>
  )
}

export default CoffeeList
