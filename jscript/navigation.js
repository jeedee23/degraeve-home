const back = document.querySelector('#back');
if (back && history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) {
  back.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    history.back();
  });
}
