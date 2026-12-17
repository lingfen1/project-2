import type { ComposedDoc } from '../../lib/compose'

export function DocPreview({ doc, seal = true }: { doc: ComposedDoc; seal?: boolean }) {
  return (
    <div className="doc-page">
      <div className="doc-title">{doc.title}</div>
      {doc.parties.map((p, i) => (
        <p key={i} className="noindent">
          <b>{p.label}：</b>
          {p.text}
        </p>
      ))}
      {doc.cause && (
        <p className="noindent">
          <b>案由：</b>
          {doc.cause}
        </p>
      )}
      <div className="doc-h">诉讼请求：</div>
      {doc.claims.map((c, i) => (
        <p key={i}>
          {i + 1}. {c}
        </p>
      ))}
      <div className="doc-h">事实与理由：</div>
      {doc.facts.map((f, i) => (
        <p key={i}>{f}</p>
      ))}
      {doc.evidence.length > 0 && (
        <>
          <div className="doc-h">证据和证据来源：</div>
          {doc.evidence.map((e, i) => (
            <p key={i}>
              {i + 1}. {e}
            </p>
          ))}
        </>
      )}
      {doc.statutes.length > 0 && (
        <>
          <div className="doc-h">法律依据：</div>
          {doc.statutes.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </>
      )}
      <p className="noindent" style={{ marginTop: '1.6em' }}>
        此致
      </p>
      <p className="noindent">
        <b>{doc.courtName}</b>
      </p>
      <p className="doc-sign">起诉人（签名）：{doc.signer}</p>
      <p className="doc-sign" style={{ marginTop: '.4em' }}>
        {doc.date}
      </p>
      <p className="noindent" style={{ marginTop: '1.6em', fontSize: '.9em' }}>
        附：{doc.attachments.join('；')}。
      </p>
      {seal && (
        <div className="doc-seal">
          德润智诉
          <br />
          AI 校验
        </div>
      )}
    </div>
  )
}
