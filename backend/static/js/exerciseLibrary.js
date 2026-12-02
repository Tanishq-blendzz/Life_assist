/* ============================================================
   Exercise Library Module — LifeAssist AI
   Handles browsing, search, and category filtering of exercises.
   Consolidated to support dynamic filter options, pagination (limit 40),
   and premium details modal loading.
============================================================ */

(() => {

function localIsFavorite(id) {
  if (window.isFavorite) return window.isFavorite(id);
  try {
    const raw = localStorage.getItem('fitnessHub.favorites.v1');
    const favs = raw ? JSON.parse(raw) : [];
    return favs.includes(id);
  } catch (e) {
    return false;
  }
}

function localToggleFavorite(id) {
  if (window.toggleFavorite) return window.toggleFavorite(id);
  try {
    const raw = localStorage.getItem('fitnessHub.favorites.v1');
    let favs = raw ? JSON.parse(raw) : [];
    if (favs.includes(id)) {
      favs = favs.filter(x => x !== id);
    } else {
      favs.push(id);
    }
    localStorage.setItem('fitnessHub.favorites.v1', JSON.stringify(favs));
    if (window.showToast) window.showToast(favs.includes(id) ? 'Added to favorites ♥' : 'Removed from favorites');
  } catch (e) {}
}

const ExerciseLibrary = {
  selectedCategory: 'All', // Filter chip selected
  searchQuery: '',
  selectedMuscle: '',
  selectedEquipment: '',
  selectedDifficulty: '',
  selectedCategoryFilter: '',
  selectedSort: 'newest',
  favOnly: false,
  limit: 40,
  initialized: false,

  init() {
    if (!this.initialized) {
      this.setupListeners();
      this.populateFilters();
      this.initialized = true;
    }
    this.resetFilters();
    this.renderCategories();
    this.renderGrid();
  },

  resetFilters() {
    this.selectedCategory = 'All';
    this.searchQuery = '';
    this.selectedMuscle = '';
    this.selectedEquipment = '';
    this.selectedDifficulty = '';
    this.selectedCategoryFilter = '';
    this.selectedSort = 'newest';
    this.favOnly = false;
    this.limit = 40;

    // Reset DOM values
    const searchInput = document.getElementById('exerciseSearchInput');
    if (searchInput) searchInput.value = '';
    const muscleSelect = document.getElementById('filterMuscle');
    if (muscleSelect) muscleSelect.value = '';
    const equipSelect = document.getElementById('filterEquipment');
    if (equipSelect) equipSelect.value = '';
    const diffSelect = document.getElementById('filterDifficulty');
    if (diffSelect) diffSelect.value = '';
    const catSelect = document.getElementById('filterCategory');
    if (catSelect) catSelect.value = '';
    const sortSelect = document.getElementById('sortExercises');
    if (sortSelect) sortSelect.value = 'newest';
    const favBtn = document.getElementById('favoritesOnlyBtn');
    if (favBtn) favBtn.classList.remove('active');
  },

  setupListeners() {
    const searchInput = document.getElementById('exerciseSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.limit = 40;
        this.renderGrid();
      });
    }

    const filterMuscle = document.getElementById('filterMuscle');
    if (filterMuscle) {
      filterMuscle.addEventListener('change', (e) => {
        this.selectedMuscle = e.target.value;
        this.limit = 40;
        this.renderGrid();
      });
    }

    const filterEquipment = document.getElementById('filterEquipment');
    if (filterEquipment) {
      filterEquipment.addEventListener('change', (e) => {
        this.selectedEquipment = e.target.value;
        this.limit = 40;
        this.renderGrid();
      });
    }

    const filterDifficulty = document.getElementById('filterDifficulty');
    if (filterDifficulty) {
      filterDifficulty.addEventListener('change', (e) => {
        this.selectedDifficulty = e.target.value;
        this.limit = 40;
        this.renderGrid();
      });
    }

    const filterCategory = document.getElementById('filterCategory');
    if (filterCategory) {
      filterCategory.addEventListener('change', (e) => {
        this.selectedCategoryFilter = e.target.value;
        this.limit = 40;
        this.renderGrid();
      });
    }

    const sortExercises = document.getElementById('sortExercises');
    if (sortExercises) {
      sortExercises.addEventListener('change', (e) => {
        this.selectedSort = e.target.value;
        this.limit = 40;
        this.renderGrid();
      });
    }

    const favBtn = document.getElementById('favoritesOnlyBtn');
    if (favBtn) {
      favBtn.addEventListener('click', () => {
        this.favOnly = !this.favOnly;
        if (this.favOnly) {
          favBtn.classList.add('active');
        } else {
          favBtn.classList.remove('active');
        }
        this.limit = 40;
        this.renderGrid();
      });
    }

    // Grid interaction handler (Favorites, Details popup, Logging)
    const grid = document.getElementById('exerciseGrid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const favBtnEl = e.target.closest('[data-fav]');
        const detailBtnEl = e.target.closest('[data-detail]');
        const addBtnEl = e.target.closest('[data-add]');
        const card = e.target.closest('.ae-ex-card');

        if (favBtnEl) {
          e.stopPropagation();
          const exId = favBtnEl.dataset.fav;
          localToggleFavorite(exId);
          this.renderGrid();
        } else if (detailBtnEl) {
          e.stopPropagation();
          const exId = detailBtnEl.dataset.detail;
          const ex = window.EXERCISES.find(item => item.id === exId);
          if (ex && window.WorkoutBuilder) {
            window.WorkoutBuilder.openLogger(ex);
          }
        } else if (addBtnEl) {
          e.stopPropagation();
          const exId = addBtnEl.dataset.add;
          const ex = window.EXERCISES.find(item => item.id === exId);
          if (ex && window.WorkoutBuilder) {
            window.WorkoutBuilder.openLogger(ex);
          }
        } else if (card) {
          const exId = card.dataset.id;
          const ex = window.EXERCISES.find(item => item.id === exId);
          if (ex && window.WorkoutBuilder) {
            window.WorkoutBuilder.openLogger(ex);
          }
        }
      });
    }
  },

  populateFilters() {
    const muscles = [...new Set(window.EXERCISES.map(e => e.primaryMuscle))].sort();
    const equipment = [...new Set(window.EXERCISES.map(e => e.equipment))].sort();
    const categories = [...new Set(window.EXERCISES.map(e => e.category))].sort();

    const muscleSel = document.getElementById('filterMuscle');
    if (muscleSel) {
      muscleSel.innerHTML = '<option value="">All Muscles</option>' +
        muscles.map(m => `<option value="${m}">${m}</option>`).join('');
    }

    const equipSel = document.getElementById('filterEquipment');
    if (equipSel) {
      equipSel.innerHTML = '<option value="">All Equipment</option>' +
        equipment.map(eq => `<option value="${eq}">${eq}</option>`).join('');
    }

    const catSel = document.getElementById('filterCategory');
    if (catSel) {
      catSel.innerHTML = '<option value="">All Categories</option>' +
        categories.map(c => `<option value="${c}">${c}</option>`).join('');
    }
  },

  renderCategories() {
    const categories = [
      'All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps',
      'Legs', 'Core', 'Abs', 'Forearms', 'Glutes', 'Cardio', 'Full Body'
    ];

    let catContainer = document.getElementById('libraryCategoryChips');
    if (!catContainer) {
      catContainer = document.createElement('div');
      catContainer.id = 'libraryCategoryChips';
      catContainer.className = 'ae-categories';
      catContainer.style.marginBottom = '16px';
      catContainer.style.gap = '8px';
      catContainer.style.display = 'flex';
      catContainer.style.overflowX = 'auto';
      catContainer.style.paddingBottom = '8px';
      
      const gridEl = document.getElementById('exerciseGrid');
      if (gridEl) {
        gridEl.parentNode.insertBefore(catContainer, gridEl);
      }
    }

    catContainer.innerHTML = categories.map(cat => {
      const activeClass = this.selectedCategory === cat ? 'active' : '';
      return `<button type="button" class="ae-cat-chip ${activeClass}" data-category="${cat}" style="flex-shrink:0; padding:6px 14px; border:1px solid var(--line); border-radius:20px; font-size:12px; font-weight:600; background:var(--surface); color:var(--ink); transition:all 0.15s; cursor:pointer;">${cat}</button>`;
    }).join('');

    // Rebind chip click listener
    const newChips = catContainer.cloneNode(true);
    catContainer.parentNode.replaceChild(newChips, catContainer);
    
    newChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-category]');
      if (chip) {
        this.selectedCategory = chip.dataset.category;
        this.renderCategories();
        this.limit = 40;
        this.renderGrid();
      }
    });
  },

  renderGrid() {
    const grid = document.getElementById('exerciseGrid');
    if (!grid) return;

    let filtered = [...(window.EXERCISES || [])];

    // Category Chips filter
    if (this.selectedCategory !== 'All') {
      filtered = filtered.filter(e => e.category === this.selectedCategory);
    }

    // Search query filter
    if (this.searchQuery) {
      filtered = filtered.filter(e => 
        e.name.toLowerCase().includes(this.searchQuery) ||
        e.primaryMuscle.toLowerCase().includes(this.searchQuery) ||
        e.equipment.toLowerCase().includes(this.searchQuery)
      );
    }

    // Dropdown filters
    if (this.selectedMuscle) {
      filtered = filtered.filter(e => e.primaryMuscle === this.selectedMuscle);
    }
    if (this.selectedEquipment) {
      filtered = filtered.filter(e => e.equipment === this.selectedEquipment);
    }
    if (this.selectedDifficulty) {
      filtered = filtered.filter(e => e.difficulty === this.selectedDifficulty);
    }
    if (this.selectedCategoryFilter) {
      filtered = filtered.filter(e => e.category === this.selectedCategoryFilter);
    }
    if (this.favOnly) {
      filtered = filtered.filter(e => localIsFavorite(e.id));
    }

    // Sorting
    const diffOrder = { Beginner: 0, Intermediate: 1, Expert: 2, Advanced: 2 };
    if (this.selectedSort === 'az') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (this.selectedSort === 'difficulty') {
      filtered.sort((a, b) => diffOrder[a.difficulty] - diffOrder[b.difficulty]);
    } else if (this.selectedSort === 'favorites') {
      filtered.sort((a, b) => (localIsFavorite(b.id) ? 1 : 0) - (localIsFavorite(a.id) ? 1 : 0));
    } else {
      // Default: newest / reverse index order
      filtered.sort((a, b) => b.id.localeCompare(a.id));
    }

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="ae-empty" style="color:var(--muted); grid-column: 1/-1; text-align:center; padding: 40px 0;">No exercises match your filters.</div>';
      return;
    }

    const displayed = filtered.slice(0, this.limit);

    let gridHtml = displayed.map(ex => {
      const fav = localIsFavorite(ex.id);
      const badgeColor = ex.difficulty === 'Beginner' ? 'text-green bg-green-soft' :
                         ex.difficulty === 'Intermediate' ? 'text-blue bg-blue-soft' : 'text-orange bg-orange-soft';
      const isVideo = ex.preview && (ex.preview.endsWith('.mp4') || ex.preview.endsWith('.webm'));
      const primaryThumb = (!isVideo && ex.preview) ? ex.preview : (ex.thumbnail || '/static/assets/exercises/barbell-bench-press.webp');
      const fallbackThumb = ex.thumbnail || '/static/assets/exercises/barbell-bench-press.webp';

      return `
        <div class="ae-ex-card card-premium-layout" data-id="${ex.id}" style="display:flex; flex-direction:row; align-items:center; padding:12px 16px; gap:16px; border:1px solid var(--line); border-radius:16px; text-align:left; background:var(--surface); transition:all 0.2s; cursor:pointer; width:100%; box-sizing:border-box; min-height:124px; position:relative;" role="button" tabindex="0">
          
          <!-- Left Side: Working Exercise GIF/Image Preview -->
          <div class="card-thumb-wrapper" style="width:100px; height:100px; flex-shrink:0; border-radius:12px; overflow:hidden; background:#ffffff; display:flex; align-items:center; justify-content:center; border:1px solid rgba(0,0,0,0.06); position:relative;">
            <img src="${primaryThumb}" data-fallback="${fallbackThumb}" alt="${ex.name}" loading="lazy" class="card-thumb" style="width:100%; height:100%; object-fit:contain; transition:transform 0.3s ease;" onerror="if(this.dataset.fallback && this.src !== this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback='';}else{this.style.display='none';this.nextElementSibling.style.display='flex';}">
            <div class="card-thumb-fallback" style="display:none; width:100%; height:100%; align-items:center; justify-content:center; background:var(--purple-light); color:var(--purple); font-size:26px;">
              <i class="bi ${ex.icon || 'bi-lightning-charge-fill'}"></i>
            </div>
            
            <!-- Favorite button inside thumb wrapper -->
            <button type="button" class="ex-fav-btn ${fav ? 'active' : ''}" data-fav="${ex.id}" style="position:absolute; top:6px; right:6px; z-index:2; background:rgba(255,255,255,0.88); border:1px solid rgba(0,0,0,0.06); display:flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:50%; font-size:12px; color:var(--purple); cursor:pointer; transition:transform 0.15s;" title="Favorite">
              ${fav ? '♥' : '♡'}
            </button>
          </div>
          
          <!-- Center: Information -->
          <div class="card-info-content" style="flex:1; min-width:0; display:flex; flex-direction:column; gap:4px;">
            <strong style="font-size:15px; font-weight:700; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px;">${ex.name}</strong>
            <span style="font-size:12px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ex.primaryMuscle} · ${ex.equipment}</span>
            
            <div style="margin-top:4px;">
              <span class="badge-difficulty ${badgeColor}" style="padding:3px 10px; border-radius:999px; font-size:10px; font-weight:600; display:inline-block;">${ex.difficulty}</span>
            </div>
          </div>
          
          <!-- Right Side: Add Action Button -->
          <div class="card-action-right" data-add="${ex.id}" style="display:flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:50%; background:var(--purple-light); color:var(--purple); font-size:16px; flex-shrink:0; transition:background 0.2s, transform 0.2s;">
            <i class="bi bi-plus-lg"></i>
          </div>
          
        </div>
      `;
    }).join('');

    // Load More button if total elements exceed limit
    if (filtered.length > this.limit) {
      gridHtml += `
        <div class="ae-load-more" style="grid-column: 1/-1; text-align: center; padding: 20px 0;">
          <button type="button" class="primary-btn" id="libraryLoadMoreBtn" style="max-width: 200px; margin: 0 auto; display: inline-block;">Load More</button>
        </div>
      `;
    }

    grid.innerHTML = gridHtml;

    // Attach load more click listener inside the grid
    const loadMoreBtn = document.getElementById('libraryLoadMoreBtn');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.limit += 40;
        this.renderGrid();
      });
    }
  }
};

window.ExerciseLibrary = ExerciseLibrary;

})();
