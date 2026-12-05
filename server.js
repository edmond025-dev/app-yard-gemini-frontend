
const { createServer } = require('http')
const next = require('next')

const app = next({
  dev: false,
  hostname: '127.0.0.1',
  port: process.env.PORT || 3000,
})

const handle = app.getRequestHandler()

app.prepare().then(() => {
  createServer((req, res) => {
    handle(req, res)
  }).listen(app.options.port, '0.0.0.0', () => {
    console.log(`Next.js running on port ${app.options.port}`)
  })
})
