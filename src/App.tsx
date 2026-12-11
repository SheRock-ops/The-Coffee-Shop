import './App.css'
import Header from './components/Header'
import Counter from './components/Counter'
import CoffeeList from './components/CoffeeList'
import Footer from './components/Footer'
import coffeeData from './data/coffeeData'

function App() {
  return (
    <>
      <Header />

      <main>
        <Counter />

        <h2>Our Coffee Menu</h2>

        <CoffeeList coffees={coffeeData} />
      </main>

      <Footer />
    </>
  )
}

export default App