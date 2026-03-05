chrome.runtime.sendMessage({ type: 'GET_SESSION' }, (response) => {
  const el = document.getElementById('status');
  if (response?.session) {
    el.className = 'status active';
    el.innerHTML = '<span class="dot red"></span>Recording session...';
  }
});
