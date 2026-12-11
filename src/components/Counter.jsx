import { useState } from 'react'

function Counter() {
  const [count, setCount] = useState(0)

  return (
    <div className="counter">
      <h2>Coffee Counter</h2>
      <h3>Current Count: {count}</h3>

      <button onClick={() => setCount(prevCount => prevCount + 1)}>
        Increase
      </button>

      <button onClick={() => setCount(prevCount => Math.max(0, prevCount - 1))}>
        Decrease
      </button>

      <button onClick={() => setCount(0)}>
        Reset
      </button>
    </div>
  )
}

export default Counter