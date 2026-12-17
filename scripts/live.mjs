// Keep paid model checks opt-in and work on both Windows and Unix.
import { startVitest } from 'vitest/node'

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('Set ANTHROPIC_API_KEY only when intentionally running the paid model checks.')
  process.exitCode = 1
} else {
  process.env.RUN_LIVE = '1'
  const runner = await startVitest('test', ['test/golden.live.test.ts', 'test/schema-probe.live.test.ts'], {
    watch: false,
  })
  await runner.close()
}
