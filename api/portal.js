const express = require('express')
const events = require('../calendar')
const app = express()
app.disable('x-powered-by')

// Public showcase: serve the catalog only, even when Atlas variables exist.
app.use((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET' && req.query.route === 'events') {
    return res.json({ events, admin: false, preview: true })
  }
  return res.status(403).json('Showcase only. Shared registrations are disabled.')
})
module.exports = app
