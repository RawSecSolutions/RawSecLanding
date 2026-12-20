export function SectionTitle({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {lead ? <p>{lead}</p> : null}
    </div>
  )
}
