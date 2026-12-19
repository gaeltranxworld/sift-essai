// The starting point of your Sift: it reads one thread as JSON on standard input and writes one JSON object on
// standard output (SPEC.md, section 2). This one answers the same thing for every thread, so it scores low: replace
// it with your build, in any language, and write the command that runs it in thinklikeai.json ("cmd").
let input = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => (input += chunk))
process.stdin.on('end', () => {
  JSON.parse(input) // the thread: { threadId, subject, messages: [{ from, to, subject, body, receivedAt }] }
  process.stdout.write(JSON.stringify({ category: 'fyi', needsReply: false }))
})
