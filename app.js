
const { createServer } = require('node:http')
const next = require('next')

const app = next({
  dev: false,
})

const handle = app.getRequestHandler()

app.prepare().then(() => {
  const server = createServer((req, res) => {
    handle(req, res)
  })

  server.listen(process.env.PORT || 3000, () => {
    console.log('AppYard Next.js server started')
  })
})
