import { useOutletContext } from 'react-router-dom'
import SessionForm from '../../components/SessionForm'
import type { StudySession } from '../../lib/study'

export function Component() {
  return <SessionForm initial={useOutletContext<StudySession>()} />
}
