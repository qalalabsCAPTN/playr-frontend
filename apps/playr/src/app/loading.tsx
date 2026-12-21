export default function GlobalLoading() {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: 'var(--page-bg, #f4f1ea)', color: 'var(--fg, #16181d)' }}
    >
      <p style={{ fontSize: 14, fontWeight: 500 }}>Loading</p>
    </div>
  );
}
