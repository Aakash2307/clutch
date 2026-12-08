import { Link } from 'react-router-dom'

function LandingPage() {
  return (
    <div>
      <h1>CLUTCH</h1>
      <p>Sports Auction Management Platform</p>
      <Link to="/login">Organiser Login</Link>
    </div>
  )
}

export default LandingPage