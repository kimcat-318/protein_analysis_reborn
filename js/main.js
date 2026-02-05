// 전역 변수
let allProducts = [];
let filteredProducts = [];
let selectedProducts = new Set();

// DOM 요소
const productsList = document.getElementById('productsList');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const sortBy = document.getElementById('sortBy');
const productCount = document.getElementById('productCount');
const compareBar = document.getElementById('compareBar');
const compareCount = document.getElementById('compareCount');
const compareBtn = document.getElementById('compareBtn');
const clearCompareBtn = document.getElementById('clearCompare');
const compareModal = document.getElementById('compareModal');
const compareModalBody = document.getElementById('compareModalBody');

// 필터 요소
const proteinMin = document.getElementById('proteinMin');
const proteinMax = document.getElementById('proteinMax');
const sugarMin = document.getElementById('sugarMin');
const sugarMax = document.getElementById('sugarMax');
const caloriesMin = document.getElementById('caloriesMin');
const caloriesMax = document.getElementById('caloriesMax');
const priceMin = document.getElementById('priceMin');
const priceMax = document.getElementById('priceMax');
const sweetenerFilter = document.getElementById('sweetenerFilter');
const proteinTypeFilter = document.getElementById('proteinTypeFilter');
const featuresFilter = document.getElementById('featuresFilter');

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    initializeFilters();
    loadProducts();
    attachEventListeners();
});

// 이벤트 리스너 연결
function attachEventListeners() {
    // 검색
    searchInput.addEventListener('input', debounce(applyFiltersAndSort, 300));
    
    // 정렬
    sortBy.addEventListener('change', applyFiltersAndSort);
    
    // 필터 범위 슬라이더
    proteinMin.addEventListener('input', updateRangeValues);
    proteinMax.addEventListener('input', updateRangeValues);
    sugarMin.addEventListener('input', updateRangeValues);
    sugarMax.addEventListener('input', updateRangeValues);
    caloriesMin.addEventListener('input', updateRangeValues);
    caloriesMax.addEventListener('input', updateRangeValues);
    priceMin.addEventListener('input', updateRangeValues);
    priceMax.addEventListener('input', updateRangeValues);
    
    // 필터 버튼
    document.getElementById('applyFilters').addEventListener('click', applyFiltersAndSort);
    document.getElementById('resetFilters').addEventListener('click', resetFilters);
    
    // 비교 기능
    compareBtn.addEventListener('click', showCompareModal);
    clearCompareBtn.addEventListener('click', clearComparison);
    
    // 모달 닫기
    document.querySelector('.close-modal').addEventListener('click', closeModal);
    compareModal.addEventListener('click', (e) => {
        if (e.target === compareModal) closeModal();
    });
}

// 필터 초기화
function initializeFilters() {
    updateRangeValues();
}

// 범위 값 업데이트
function updateRangeValues() {
    document.getElementById('proteinMinValue').textContent = proteinMin.value + 'g';
    document.getElementById('proteinMaxValue').textContent = proteinMax.value + 'g';
    document.getElementById('sugarMinValue').textContent = sugarMin.value + 'g';
    document.getElementById('sugarMaxValue').textContent = sugarMax.value + 'g';
    document.getElementById('caloriesMinValue').textContent = caloriesMin.value;
    document.getElementById('caloriesMaxValue').textContent = caloriesMax.value;
    document.getElementById('priceMinValue').textContent = priceMin.value;
    document.getElementById('priceMaxValue').textContent = priceMax.value;
}

// 제품 데이터 로드
async function loadProducts() {
    try {
        loadingState.style.display = 'block';
        emptyState.style.display = 'none';
        productsList.innerHTML = '';
        
        const response = await fetch('tables/protein_drinks?limit=100');
        const result = await response.json();
        
        allProducts = result.data;
        filteredProducts = [...allProducts];
        
        applyFiltersAndSort();
    } catch (error) {
        console.error('제품 데이터 로드 실패:', error);
        loadingState.innerHTML = '<i class="fas fa-exclamation-triangle"></i> 데이터를 불러오는데 실패했습니다.';
    }
}

// 필터 및 정렬 적용
function applyFiltersAndSort() {
    // 검색어 필터
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    // 범위 필터
    const filters = {
        proteinMin: parseFloat(proteinMin.value),
        proteinMax: parseFloat(proteinMax.value),
        sugarMin: parseFloat(sugarMin.value),
        sugarMax: parseFloat(sugarMax.value),
        caloriesMin: parseFloat(caloriesMin.value),
        caloriesMax: parseFloat(caloriesMax.value),
        priceMin: parseFloat(priceMin.value),
        priceMax: parseFloat(priceMax.value)
    };
    
    // 체크박스 필터
    const selectedSweeteners = getSelectedCheckboxes(sweetenerFilter);
    const selectedProteinTypes = getSelectedCheckboxes(proteinTypeFilter);
    const selectedFeatures = getSelectedCheckboxes(featuresFilter);
    
    // 필터 적용
    filteredProducts = allProducts.filter(product => {
        // 검색어 필터
        if (searchTerm && !product.name.toLowerCase().includes(searchTerm) && 
            !product.brand.toLowerCase().includes(searchTerm)) {
            return false;
        }
        
        // 범위 필터
        if (product.protein < filters.proteinMin || product.protein > filters.proteinMax) return false;
        if (product.sugar < filters.sugarMin || product.sugar > filters.sugarMax) return false;
        if (product.calories < filters.caloriesMin || product.calories > filters.caloriesMax) return false;
        if (product.price < filters.priceMin || product.price > filters.priceMax) return false;
        
        // 대체당 필터
        if (selectedSweeteners.length > 0) {
            const matches = selectedSweeteners.some(sweetener => 
                product.artificial_sweetener.includes(sweetener)
            );
            if (!matches) return false;
        }
        
        // 단백질 종류 필터
        if (selectedProteinTypes.length > 0) {
            const matches = selectedProteinTypes.some(type => 
                product.protein_type.includes(type)
            );
            if (!matches) return false;
        }
        
        // 제품 특성 필터
        if (selectedFeatures.length > 0) {
            const matches = selectedFeatures.some(feature => 
                product.features.includes(feature)
            );
            if (!matches) return false;
        }
        
        return true;
    });
    
    // 정렬 적용
    sortProducts();
    
    // 화면 렌더링
    renderProducts();
}

// 체크박스 선택 값 가져오기
function getSelectedCheckboxes(container) {
    const checkboxes = container.querySelectorAll('input[type="checkbox"]:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

// 제품 정렬
function sortProducts() {
    const sortValue = sortBy.value;
    
    filteredProducts.sort((a, b) => {
        switch (sortValue) {
            case 'protein-desc':
                return b.protein - a.protein;
            case 'protein-asc':
                return a.protein - b.protein;
            case 'sugar-asc':
                return a.sugar - b.sugar;
            case 'sugar-desc':
                return b.sugar - a.sugar;
            case 'calories-asc':
                return a.calories - b.calories;
            case 'calories-desc':
                return b.calories - a.calories;
            case 'price-asc':
                return a.price - b.price;
            case 'price-desc':
                return b.price - a.price;
            default:
                return 0;
        }
    });
}

// 제품 렌더링
function renderProducts() {
    loadingState.style.display = 'none';
    
    if (filteredProducts.length === 0) {
        emptyState.style.display = 'block';
        productsList.innerHTML = '';
        productCount.textContent = '0개의 제품';
        return;
    }
    
    emptyState.style.display = 'none';
    productCount.textContent = `${filteredProducts.length}개의 제품`;
    
    productsList.innerHTML = filteredProducts.map(product => createProductCard(product)).join('');
    
    // 체크박스 이벤트 리스너 추가
    document.querySelectorAll('.compare-checkbox input').forEach(checkbox => {
        checkbox.addEventListener('change', handleCompareCheckbox);
    });
}

// 제품 카드 생성
function createProductCard(product) {
    const isSelected = selectedProducts.has(product.id);
    
    return `
        <div class="product-card ${isSelected ? 'selected' : ''}" data-id="${product.id}">
            <div class="compare-checkbox">
                <input type="checkbox" ${isSelected ? 'checked' : ''} data-id="${product.id}">
            </div>
            
            <div class="product-header">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-brand">${product.brand}</p>
            </div>
            
            <div class="product-nutrition">
                <div class="nutrition-item">
                    <span class="nutrition-label">단백질</span>
                    <span class="nutrition-value highlight-protein">${product.protein}g</span>
                </div>
                <div class="nutrition-item">
                    <span class="nutrition-label">당</span>
                    <span class="nutrition-value highlight-sugar">${product.sugar}g</span>
                </div>
                <div class="nutrition-item">
                    <span class="nutrition-label">칼로리</span>
                    <span class="nutrition-value highlight-calories">${product.calories}kcal</span>
                </div>
                <div class="nutrition-item">
                    <span class="nutrition-label">용량</span>
                    <span class="nutrition-value">${product.volume}ml</span>
                </div>
            </div>
            
            <div class="product-details">
                <div class="detail-row">
                    <span class="detail-label">탄수화물</span>
                    <span class="detail-value">${product.carbs}g</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">지방</span>
                    <span class="detail-value">${product.fat}g</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">맛</span>
                    <span class="detail-value">${product.flavor}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">단백질 종류</span>
                    <span class="detail-value">${product.protein_type}</span>
                </div>
            </div>
            
            <div class="product-tags">
                ${product.artificial_sweetener !== '없음' ? 
                    `<span class="tag tag-sweetener">${product.artificial_sweetener}</span>` : 
                    '<span class="tag tag-sweetener">천연당</span>'}
                ${product.features.split(',').map(f => 
                    `<span class="tag tag-feature">${f.trim()}</span>`
                ).join('')}
            </div>
            
            <div class="product-price">
                ${product.price.toLocaleString()}원
            </div>
        </div>
    `;
}

// 비교 체크박스 핸들러
function handleCompareCheckbox(e) {
    const productId = e.target.dataset.id;
    const card = document.querySelector(`.product-card[data-id="${productId}"]`);
    
    if (e.target.checked) {
        if (selectedProducts.size >= 5) {
            alert('최대 5개 제품까지 비교할 수 있습니다.');
            e.target.checked = false;
            return;
        }
        selectedProducts.add(productId);
        card.classList.add('selected');
    } else {
        selectedProducts.delete(productId);
        card.classList.remove('selected');
    }
    
    updateCompareBar();
}

// 비교 바 업데이트
function updateCompareBar() {
    compareCount.textContent = selectedProducts.size;
    
    if (selectedProducts.size > 0) {
        compareBar.style.display = 'block';
        setTimeout(() => compareBar.classList.add('active'), 10);
    } else {
        compareBar.classList.remove('active');
        setTimeout(() => compareBar.style.display = 'none', 300);
    }
}

// 비교 초기화
function clearComparison() {
    selectedProducts.clear();
    document.querySelectorAll('.compare-checkbox input').forEach(cb => cb.checked = false);
    document.querySelectorAll('.product-card').forEach(card => card.classList.remove('selected'));
    updateCompareBar();
}

// 비교 모달 표시
function showCompareModal() {
    if (selectedProducts.size < 2) {
        alert('비교하려면 최소 2개 제품을 선택해주세요.');
        return;
    }
    
    const selectedProductsData = allProducts.filter(p => selectedProducts.has(p.id));
    renderCompareTable(selectedProductsData);
    compareModal.classList.add('active');
}

// 비교 테이블 렌더링
function renderCompareTable(products) {
    const rows = [
        { label: '제품명', key: 'name' },
        { label: '브랜드', key: 'brand' },
        { label: '단백질 (g)', key: 'protein', highlight: true, higher: true },
        { label: '당 (g)', key: 'sugar', highlight: true, higher: false },
        { label: '칼로리 (kcal)', key: 'calories', highlight: true, higher: false },
        { label: '탄수화물 (g)', key: 'carbs' },
        { label: '지방 (g)', key: 'fat', highlight: true, higher: false },
        { label: '용량 (ml)', key: 'volume' },
        { label: '가격 (원)', key: 'price', highlight: true, higher: false },
        { label: '맛', key: 'flavor' },
        { label: '단백질 종류', key: 'protein_type' },
        { label: '대체당', key: 'artificial_sweetener' },
        { label: '특성', key: 'features' }
    ];
    
    let tableHTML = '<table class="compare-table"><thead><tr><th>항목</th>';
    products.forEach(product => {
        tableHTML += `<th>${product.name}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';
    
    rows.forEach(row => {
        tableHTML += '<tr><td class="row-label">' + row.label + '</td>';
        
        if (row.highlight && typeof products[0][row.key] === 'number') {
            const values = products.map(p => p[row.key]);
            const bestValue = row.higher ? Math.max(...values) : Math.min(...values);
            
            products.forEach(product => {
                const value = product[row.key];
                const isBest = value === bestValue;
                const displayValue = row.key === 'price' ? value.toLocaleString() : value;
                tableHTML += `<td class="${isBest ? 'best-value' : ''}">${displayValue}</td>`;
            });
        } else {
            products.forEach(product => {
                const value = product[row.key];
                const displayValue = row.key === 'price' ? value.toLocaleString() : value;
                tableHTML += `<td>${displayValue}</td>`;
            });
        }
        
        tableHTML += '</tr>';
    });
    
    tableHTML += '</tbody></table>';
    compareModalBody.innerHTML = tableHTML;
}

// 모달 닫기
function closeModal() {
    compareModal.classList.remove('active');
}

// 필터 초기화
function resetFilters() {
    searchInput.value = '';
    
    proteinMin.value = 0;
    proteinMax.value = 30;
    sugarMin.value = 0;
    sugarMax.value = 20;
    caloriesMin.value = 0;
    caloriesMax.value = 200;
    priceMin.value = 0;
    priceMax.value = 4000;
    
    document.querySelectorAll('.checkbox-group input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });
    
    sortBy.value = 'protein-desc';
    
    updateRangeValues();
    applyFiltersAndSort();
}

// 디바운스 유틸리티
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}