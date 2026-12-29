/** Home page: value strip, category tiles and the three product rails. */
(function () {
  const { escapeHtml, renderSkeletons, ICONS, toast } = window.UI;

  const VALUE_ITEMS = [
    { icon: 'truck', title: 'Free shipping over ₹1,499', text: 'Delivered in 2–4 working days' },
    { icon: 'shield', title: '240 GSM organic cotton', text: 'Heavyweight, never see-through' },
    { icon: 'sparkle', title: '30-day free returns', text: 'Wear it, love it or send it back' },
    { icon: 'phone', title: 'Sizing help on chat', text: 'Talk to us on WhatsApp' },
  ];

  // Fallback imagery keeps category tiles looking complete when a category has
  // no image set in the admin console.
  const CATEGORY_IMAGES = {
    'Graphic Tees': 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=700&q=80',
    Oversized: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=700&q=80',
    Essentials: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=80',
    'Crop Tops': 'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=700&q=80',
    'Long Sleeve': 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=700&q=80',
    Polo: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=700&q=80',
    Premium: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=700&q=80',
    'Vintage Wash': 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=700&q=80',
  };

  const categoryImage = (category) => category.image || CATEGORY_IMAGES[category.name] || '';

  const mountValueStrip = () => {
    const host = document.querySelector('[data-value-strip]');
    host.innerHTML = VALUE_ITEMS.map(
      (item) => `
      <div class="value-item">
        ${ICONS[item.icon]}
        <div><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.text)}</span></div>
      </div>`
    ).join('');
  };

  const mountNewsletter = () => {
    const form = document.querySelector('[data-newsletter]');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      form.reset();
      toast('Thanks for subscribing to LASUTRA.', 'success');
    });
  };

  const loadCategories = async () => {
    const host = document.querySelector('[data-categories]');
    host.innerHTML = Array.from({ length: 8 })
      .map(() => '<div class="skeleton" style="aspect-ratio:3/4;border-radius:12px"></div>')
      .join('');
    try {
      const { categories } = await API.categories();
      host.innerHTML = categories
        .slice(0, 8)
        .map(
          (category) => `
        <a class="category-card" href="shop.html?category=${category.id}">
          <img src="${escapeHtml(categoryImage(category))}" alt="${escapeHtml(category.name)} tees" loading="lazy" />
          <div class="category-card-body">
            <h3>${escapeHtml(category.name)}</h3>
            <span>${category.productCount || 0} style${category.productCount === 1 ? '' : 's'}</span>
          </div>
        </a>`
        )
        .join('');
    } catch (err) {
      host.innerHTML = `<div style="grid-column:1/-1" class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  };

  const loadRail = async (selector, params) => {
    const host = document.querySelector(selector);
    renderSkeletons(host, 4);
    try {
      const { products } = await API.products({ ...params, limit: 4 });
      Store.renderProducts(host, products);
    } catch (err) {
      host.innerHTML = `<div style="grid-column:1/-1" class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  };

  const init = async () => {
    mountValueStrip();
    mountNewsletter();
    await Store.init();
    await Promise.all([
      loadCategories(),
      loadRail('[data-bestsellers]', { bestseller: true, sort: 'popular' }),
      loadRail('[data-new-arrivals]', { new: true, sort: 'newest' }),
    ]);
  };

  document.addEventListener('DOMContentLoaded', init);
})();
