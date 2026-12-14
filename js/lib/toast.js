let host;
export function toast(msg, kind = 'info', ms = 3800) {
  host ||= document.getElementById('toasts');
  const n = document.createElement('div');
  n.className = `toast toast--${kind}`;
  n.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  n.textContent = msg;
  host.appendChild(n);
  setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 300); }, ms);
}
