import React, { useState, useEffect } from 'react';
import { ArrowLeft, Upload, X, CheckCircle, Landmark } from 'lucide-react';
import { Product, INITIAL_CATEGORIES } from '../data/mockData';
import { getPayoutAccounts, addPayoutAccount } from '../utils/paymentUtils';

interface ListProductPageProps {
  onAddProduct: (newProduct: Partial<Product>) => void;
  onBackToMain: () => void;
  user?: any;
}

export default function ListProductPage({ onAddProduct, onBackToMain, user }: ListProductPageProps) {
  // Form States
  const [title, setTitle] = useState('');
  const [categoryGroup, setCategoryGroup] = useState<'POP' | 'SPORTS' | 'ANALOG' | ''>('');
  const [categoryName, setCategoryName] = useState('');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState<'새상품급' | '상태우수' | '사용감 있음' | '빈티지' | ''>('');
  const [startPrice, setStartPrice] = useState<number | ''>('');
  const [minBidIncrement, setMinBidIncrement] = useState<number | ''>('');
  const [buyNowPrice, setBuyNowPrice] = useState<number | ''>('');
  const [endAt, setEndAt] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [images, setImages] = useState<string[]>([]);

  // Payout Account states
  const [payoutAccounts, setPayoutAccounts] = useState<any[]>([]);
  const [selectedPayoutAccountId, setSelectedPayoutAccountId] = useState<string>('new');
  const [newBankName, setNewBankName] = useState('국민은행');
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newAccountHolder, setNewAccountHolder] = useState('');
  const [newAccountNickname, setNewAccountNickname] = useState('');

  // Fetch payout accounts on load
  useEffect(() => {
    if (user?.id) {
      const accs = getPayoutAccounts(user.id);
      setPayoutAccounts(accs);
      if (accs.length > 0) {
        const defaultAcc = accs.find(a => a.isDefault) || accs[0];
        setSelectedPayoutAccountId(defaultAcc.id);
      } else {
        setSelectedPayoutAccountId('new');
      }
    }
  }, [user]);
  
  // Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Subcategories mapping
  const subCategories = categoryGroup 
    ? INITIAL_CATEGORIES.filter(c => c.group === categoryGroup) 
    : [];

  // Reset subcategory when major group changes
  useEffect(() => {
    setCategoryName('');
  }, [categoryGroup]);

  // Handle image upload and turn into base64
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remainingSlots = 5 - images.length;
    if (remainingSlots <= 0) {
      alert('최대 5장의 사진만 등록할 수 있습니다.');
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots) as File[];

    filesToProcess.forEach(file => {
      if (!file.type.startsWith('image/')) {
        alert('이미지 파일만 업로드할 수 있습니다.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setImages(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });

    // Clear input value so same file can be uploaded again if deleted
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  // Live validator helper
  const valForm = (isSubmit = false) => {
    const errs: Record<string, string> = {};
    const checkField = (field: string) => isSubmit || touched[field];

    if (checkField('title') && !title.trim()) {
      errs.title = '상품명을 입력해주세요.';
    }
    if (checkField('categoryGroup') && !categoryGroup) {
      errs.categoryGroup = '대분류를 선택해주세요.';
    }
    if (checkField('categoryName') && categoryGroup && !categoryName) {
      errs.categoryName = '소분류를 선택해주세요.';
    }
    if (checkField('description') && !description.trim()) {
      errs.description = '상품 설명을 상세히 채워주세요.';
    }
    if (checkField('condition') && !condition) {
      errs.condition = '상품 상태 정보를 선택해 주세요.';
    }

    // Start Price
    if (checkField('startPrice')) {
      if (startPrice === '') {
        errs.startPrice = '시작 입찰가를 책정해 주세요.';
      } else if (Number(startPrice) < 1000) {
        errs.startPrice = '시작 입찰가는 최소 1,000원 이상이어야 합니다.';
      } else if (isNaN(Number(startPrice))) {
        errs.startPrice = '숫자만 입력 가능합니다.';
      }
    }

    // Bid increments
    if (checkField('minBidIncrement')) {
      if (minBidIncrement === '') {
        errs.minBidIncrement = '최소 입찰 단위를 설정해 주세요.';
      } else if (Number(minBidIncrement) < 100) {
        errs.minBidIncrement = '최소 입찰 단위는 100원 이상이어야 합니다.';
      } else if (isNaN(Number(minBidIncrement))) {
        errs.minBidIncrement = '숫자만 입력해 주세요.';
      } else if (startPrice !== '' && Number(minBidIncrement) > Number(startPrice)) {
        errs.minBidIncrement = '최소 입찰 단위가 시작 입찰가보다 클 수 없습니다.';
      }
    }

    // Buy Now Price
    if (checkField('buyNowPrice') && buyNowPrice !== '') {
      const buyNowNum = Number(buyNowPrice);
      if (isNaN(buyNowNum)) {
        errs.buyNowPrice = '즉시낙찰가는 숫자로 입력해주세요.';
      } else if (buyNowNum <= 0) {
        errs.buyNowPrice = '즉시낙찰가는 0보다 커야 합니다.';
      } else if (startPrice !== '' && buyNowNum <= Number(startPrice)) {
        errs.buyNowPrice = '즉시낙찰가는 시작 입찰가보다 높아야 합니다.';
      } else if (minBidIncrement !== '' && buyNowNum < Number(minBidIncrement)) {
        errs.buyNowPrice = '즉시낙찰가는 최소 입찰 단위보다 작으면 안 됩니다.';
      }
    }

    // Date/time constraint
    if (checkField('endAt')) {
      if (!endAt) {
        errs.endAt = '경매 마감 시간을 설정해 주세요.';
      } else {
        const selectedDate = new Date(endAt).getTime();
        const currentDate = Date.now();
        if (selectedDate <= currentDate) {
          errs.endAt = '경매 종료시간은 현재 시간 이후로 설정해주세요.';
        }
      }
    }

    // Images count
    if (isSubmit && images.length === 0) {
      errs.images = '상품 사진을 최소 1장 이상 등록해주세요.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  useEffect(() => {
    valForm(false);
  }, [title, categoryGroup, categoryName, description, condition, startPrice, minBidIncrement, buyNowPrice, endAt, touched]);

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Mark everything as touched
    const allTouched = {
      title: true,
      categoryGroup: true,
      categoryName: true,
      description: true,
      condition: true,
      startPrice: true,
      minBidIncrement: true,
      buyNowPrice: true,
      endAt: true
    };
    setTouched(allTouched);

    const isValid = valForm(true);

    if (!isValid || images.length === 0) {
      if (images.length === 0) {
        setErrors(prev => ({ ...prev, images: '상품 사진을 최소 1장 이상 등록해주세요.' }));
      }
      // Scroll to top or first error
      window.scrollTo({ top: 300, behavior: 'smooth' });
      return;
    }

    // Payout Account integration
    if (selectedPayoutAccountId === 'new') {
      if (!newAccountNumber.trim()) {
        alert('정산 계좌번호를 입력해주세요.');
        return;
      }
      const cleanNum = newAccountNumber.replace(/[- ]/g, '');
      if (!/^[0-9]+$/.test(cleanNum)) {
        alert('계좌번호는 숫자와 하이픈(-)만 허용됩니다.');
        return;
      }
      if (cleanNum.length < 8) {
        alert('올바른 계좌번호를 입력해주세요.');
        return;
      }
      if (!newAccountHolder.trim()) {
        alert('정산계좌 예금주명을 입력해주세요.');
        return;
      }

      if (user?.id) {
        try {
          addPayoutAccount(
            user.id,
            newBankName,
            newAccountNumber,
            newAccountHolder,
            newAccountNickname || `${newBankName} 정산계좌`
          );
        } catch (err: any) {
          alert(err.message || '정산계좌 등록 중 오류가 발생했습니다.');
          return;
        }
      }
    }

    // Generate tags list
    const tags = ['유저출품', categoryGroup.toLowerCase()];
    if (tagInput.trim()) {
      tagInput.split(',').forEach(t => {
        const clean = t.trim();
        if (clean && !tags.includes(clean)) tags.push(clean);
      });
    }

    // Ready to list!
    const newProduct: Partial<Product> = {
      title,
      categoryGroup: categoryGroup as 'POP' | 'SPORTS' | 'ANALOG',
      categoryName,
      description,
      image: images[0], // Set first uploaded image as preview thumbnail representation
      startPrice: Number(startPrice),
      currentPrice: Number(startPrice),
      buyNowPrice: buyNowPrice && Number(buyNowPrice) > 0 ? Number(buyNowPrice) : null,
      hasBuyNow: buyNowPrice && Number(buyNowPrice) > 0 ? true : false,
      isInstantDealAvailable: buyNowPrice && Number(buyNowPrice) > 0 ? true : false,
      bidCount: 0,
      likeCount: 0,
      startAt: new Date().toISOString(),
      endAt: new Date(endAt).toISOString(),
      auctionType: 'ascending',
      status: 'live',
      tags,
      sellerNickname: '내 애장품 보관고',
      sellerRating: 5.0,
      condition: condition as '새상품급' | '상태우수' | '사용감 있음' | '빈티지'
    };

    onAddProduct(newProduct);
  };

  return (
    <main className="w-full min-h-screen bg-gray-50/60 py-8 px-4 md:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Back Link Button */}
        <div className="flex items-center">
          <button
            onClick={onBackToMain}
            className="page-back-link group"
          >
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
            <span>메인으로 돌아가기</span>
          </button>
        </div>

        {/* Headline Header */}
        <div className="p-6 md:p-8 rounded-2xl bg-white border border-gray-200 shadow-sm text-left relative overflow-hidden">
          <div className="relative z-10 space-y-2">
            <span className="text-[10px] uppercase font-mono font-black tracking-widest text-gray-900">
              SHOCK REGISTRATION CENTER
            </span>
            <h1 className="font-display font-black text-2xl md:text-3xl text-slate-950 tracking-tight">
              애장품 출품하기 🦈
            </h1>
            <p className="text-xs md:text-sm text-gray-500 leading-relaxed max-w-2xl font-sans">
              소장하고 있는 애장품을 경매에 올려보세요. 투명하고 정직한 실시간 아레나 경매가 펼쳐집니다.
            </p>
          </div>
          <div className="absolute right-0 bottom-0 w-64 h-64 bg-gray-200/30 rounded-full blur-3xl -mr-16 -mb-16 pointer-events-none" />
        </div>

        {/* Main Listing Form */}
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-6 md:p-10 shadow-sm space-y-8 text-left" style={{ fontFamily: 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif' }}>
          
          {/* Section 1: Basic specifications */}
          <div className="space-y-6">
            <h3 className="text-[13px] font-black tracking-wider text-gray-400 uppercase font-mono border-b border-gray-100 pb-2">
              01. 기본 정보 등록
            </h3>

            {/* Title Product Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 flex items-center justify-between">
                <span>상품명 <strong className="text-red-500">*</strong></span>
                <span className="text-[11px] font-mono text-slate-450">{title.length}/60자</span>
              </label>
              <input
                type="text"
                placeholder="예: 2002 월드컵 기념 손흥민 사인 한정 축구공"
                maxLength={60}
                value={title}
                onChange={e => setTitle(e.target.value)}
                onBlur={() => handleBlur('title')}
                className={`w-full text-xs font-semibold px-4 py-3 rounded-xl border focus:outline-none transition-all ${
                  errors.title ? 'border-rose-300 bg-rose-50/25 focus:border-red-500' : 'border-gray-200 focus:border-gray-800 bg-gray-50/30 focus:bg-white'
                }`}
              />
              {errors.title && <p className="text-[10px] text-red-500 font-bold">{errors.title}</p>}
            </div>

            {/* Categorization Dropdowns Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category Group major */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  대분류 <strong className="text-red-500">*</strong>
                </label>
                <select
                  value={categoryGroup}
                  onChange={e => {
                    setCategoryGroup(e.target.value as any);
                    handleBlur('categoryGroup');
                  }}
                  onBlur={() => handleBlur('categoryGroup')}
                  className={`w-full text-xs font-semibold px-4 py-3 rounded-xl border focus:outline-none bg-white transition-all ${
                    errors.categoryGroup ? 'border-rose-300 bg-rose-50/25' : 'border-gray-200 focus:border-gray-800'
                  }`}
                >
                  <option value="">대분류를 선택하세요</option>
                  <option value="POP">POP Culture / 대중문화</option>
                  <option value="SPORTS">SPORTS / 스포츠</option>
                  <option value="ANALOG">ANALOG / 아날로그</option>
                </select>
                {errors.categoryGroup && <p className="text-[10px] text-red-500 font-bold">{errors.categoryGroup}</p>}
              </div>

              {/* Sub Category Name dependent */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  소분류 <strong className="text-red-500">*</strong>
                </label>
                <select
                  value={categoryName}
                  disabled={!categoryGroup}
                  onChange={e => {
                    setCategoryName(e.target.value);
                    handleBlur('categoryName');
                  }}
                  onBlur={() => handleBlur('categoryName')}
                  className={`w-full text-xs font-semibold px-4 py-3 rounded-xl border focus:outline-none transition-all bg-white disabled:bg-gray-100 disabled:text-gray-400 ${
                    errors.categoryName ? 'border-rose-300 bg-rose-50/25' : 'border-gray-200 focus:border-gray-800'
                  }`}
                >
                  {!categoryGroup ? (
                    <option value="">대분류를 먼저 선택해주세요</option>
                  ) : (
                    <>
                      <option value="">소분류를 선택하세요</option>
                      {subCategories.map(sub => (
                        <option key={sub.id} value={sub.name}>
                          {sub.icon} {sub.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                {errors.categoryName && <p className="text-[10px] text-red-500 font-bold">{errors.categoryName}</p>}
              </div>
            </div>

            {/* Condition classification & custom tag row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Product State */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  상품 상태 <strong className="text-red-500">*</strong>
                </label>
                <select
                  value={condition}
                  onChange={e => {
                    setCondition(e.target.value as any);
                    handleBlur('condition');
                  }}
                  onBlur={() => handleBlur('condition')}
                  className={`w-full text-xs font-semibold px-4 py-3 rounded-xl border focus:outline-none bg-white transition-all ${
                    errors.condition ? 'border-rose-300 bg-rose-50/25' : 'border-gray-200 focus:border-gray-800'
                  }`}
                >
                  <option value="">상태를 선택하세요</option>
                  <option value="새상품급">✨ 새상품급 (보관 상태가 좋고 거의 새것에 가까운 상품)</option>
                  <option value="상태우수">⭐ 상태우수 (눈에 띄는 흠집이 거의 없는 상품)</option>
                  <option value="사용감 있음">♻️ 사용감 있음 (생활기스 또는 미세한 마찰 흔적이 있는 상품)</option>
                  <option value="빈티지">⚠️ 빈티지 (세월감이나 사용 흔적이 있으며, 일부 스크래치 또는 보관 흔적이 있을 수 있는 상품)</option>
                </select>
                {errors.condition && <p className="text-[10px] text-red-500 font-bold">{errors.condition}</p>}
              </div>

              {/* Tags delimiter inputs */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  태그 입력 <span className="text-[10px] text-gray-400 font-normal">(쉼표로 구분)</span>
                </label>
                <input
                  type="text"
                  placeholder="예: 친필사인, 한정판, 보증서유"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  className="w-full text-xs font-semibold px-4 py-3 rounded-xl border border-gray-200 focus:border-gray-800 bg-gray-50/30 focus:bg-white focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Large description block */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                상품 설명 <strong className="text-red-500">*</strong>
              </label>
              <textarea
                rows={4}
                placeholder="구입 경로, 보관 방법, 구성품 세부 내역 및 소장 가치 등을 솔직하고 상세하게 적어주세요."
                value={description}
                onChange={e => setDescription(e.target.value)}
                onBlur={() => handleBlur('description')}
                className={`w-full text-xs font-semibold px-4 py-3 rounded-xl border focus:outline-none transition-all ${
                  errors.description ? 'border-rose-300 bg-rose-50/25 focus:border-red-500' : 'border-gray-200 focus:border-gray-800 bg-gray-50/30 focus:bg-white'
                }`}
              />
              {errors.description && <p className="text-[10px] text-red-500 font-bold">{errors.description}</p>}
            </div>

          </div>

          {/* Section 2: Financial pricing & Deadline schedules */}
          <div className="space-y-6 pt-4 border-t border-gray-100">
            <h3 className="text-[13px] font-black tracking-wider text-gray-400 uppercase font-mono border-b border-gray-100 pb-2">
              02. 경매 가격 및 일정 설정
            </h3>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Start Bid Price */}
              <div className="space-y-1.5 font-sans">
                <label className="text-xs font-bold text-gray-700">
                  시작 입찰가 <strong className="text-red-500">*</strong>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1000}
                    step={100}
                    placeholder="1000"
                    value={startPrice}
                    onChange={e => setStartPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    onBlur={() => handleBlur('startPrice')}
                    className={`w-full text-xs font-mono font-bold pr-8 pl-4 py-3 rounded-xl border focus:outline-none transition-all ${
                      errors.startPrice ? 'border-rose-300 bg-rose-50/25 focus:border-red-500' : 'border-gray-200 focus:border-gray-800 bg-gray-50/30'
                    }`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-450 select-none">원</span>
                </div>
                {errors.startPrice && <p className="text-[10px] text-red-500 font-bold">{errors.startPrice}</p>}
              </div>

              {/* Minimally admissible bidding step */}
              <div className="space-y-1.5 font-sans">
                <label className="text-xs font-bold text-gray-700">
                  최소 입찰 단위 <strong className="text-red-500">*</strong>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={100}
                    step={100}
                    placeholder="100"
                    value={minBidIncrement}
                    onChange={e => setMinBidIncrement(e.target.value === '' ? '' : Number(e.target.value))}
                    onBlur={() => handleBlur('minBidIncrement')}
                    className={`w-full text-xs font-mono font-bold pr-8 pl-4 py-3 rounded-xl border focus:outline-none transition-all ${
                      errors.minBidIncrement ? 'border-rose-300 bg-rose-50/25 focus:border-red-500' : 'border-gray-200 focus:border-gray-800 bg-gray-50/30'
                    }`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-450 select-none">원</span>
                </div>
                {errors.minBidIncrement && <p className="text-[10px] text-red-500 font-bold">{errors.minBidIncrement}</p>}
              </div>

              {/* Buy Now Price (즉시낙찰가) */}
              <div className="space-y-1.5 font-sans">
                <label className="text-xs font-bold text-gray-700 flex justify-between">
                  <span>즉시낙찰가 <span className="text-[10px] text-slate-405 font-medium">(선택)</span></span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step={100}
                    placeholder="예: 120000"
                    value={buyNowPrice}
                    onChange={e => setBuyNowPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    onBlur={() => handleBlur('buyNowPrice')}
                    className={`w-full text-xs font-mono font-bold pr-8 pl-4 py-3 rounded-xl border focus:outline-none transition-all ${
                      errors.buyNowPrice ? 'border-rose-300 bg-rose-50/25 focus:border-red-500' : 'border-gray-200 focus:border-gray-800 bg-gray-50/30'
                    }`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-450 select-none">원</span>
                </div>
                {errors.buyNowPrice ? (
                  <p className="text-[10px] text-red-500 font-bold">{errors.buyNowPrice}</p>
                ) : (
                  <p className="text-[9px] text-slate-450 leading-tight">
                    구매자가 이 금액으로 바로 결제하면 경매 종료를 기다리지 않고 거래가 성사됩니다.
                  </p>
                )}
              </div>

              {/* End of live bidding countdown calendar */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  경매 마감 시간 <strong className="text-red-500">*</strong>
                </label>
                <input
                  type="datetime-local"
                  value={endAt}
                  onChange={e => setEndAt(e.target.value)}
                  onBlur={() => handleBlur('endAt')}
                  className={`w-full text-xs font-bold px-4 py-3 rounded-xl border focus:outline-none transition-all ${
                    errors.endAt ? 'border-rose-300 bg-rose-50/25 focus:border-red-500' : 'border-gray-200 focus:border-gray-800 bg-gray-50/30'
                  }`}
                />
                {errors.endAt && <p className="text-[10px] text-red-500 font-bold">{errors.endAt}</p>}
              </div>
            </div>

          </div>

          {/* Section 3: Pictures registration file uploads */}
          <div className="space-y-6 pt-4 border-t border-gray-100">
            <h3 className="text-[13px] font-black tracking-wider text-gray-400 uppercase font-mono border-b border-gray-100 pb-2">
              03. 상품 사진 등록 (1 ~ 5장)
            </h3>

            <div className="space-y-3">
              {/* Photo Selectors Grid */}
              <div className="flex flex-wrap items-center gap-4">
                
                {/* Upload Button Trigger */}
                {images.length < 5 && (
                  <label className="w-24 h-24 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-gray-300 transition-all cursor-pointer flex flex-col items-center justify-center space-y-1 shadow-sm group flex-shrink-0">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <Upload size={20} className="text-gray-800 group-hover:scale-110 transition-transform" />
                    <span className="text-[9px] font-bold text-gray-900">사진 추가</span>
                    <span className="text-[8px] font-mono font-bold text-gray-400">{images.length}/5</span>
                  </label>
                )}

                {/* Micro previews cards */}
                {images.map((img, idx) => (
                  <div key={idx} className="w-24 h-24 rounded-2xl border border-gray-200 bg-gray-50 relative overflow-hidden group flex-shrink-0 shadow-sm">
                    <img src={img} className="w-full h-full object-cover" alt={`preview-${idx}`} />
                    
                    {/* Badge showing cover pic */}
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-gray-900 text-white font-sans text-[8px] font-black z-10 leading-none shadow-sm">
                        대표
                      </span>
                    )}

                    {/* Delete Cover button overlay */}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center cursor-pointer text-white z-10"
                    >
                      <X size={16} className="transform scale-90 group-hover:scale-100 transition-transform duration-200" />
                    </button>
                  </div>
                ))}

              </div>

              {errors.images && <p className="text-[10px] text-red-500 font-bold mt-1.5">{errors.images}</p>}
              
              <ul className="text-[10px] list-disc list-inside text-slate-450 space-y-1 pl-1 line-relaxed pt-2 leading-tight">
                <li>첫 번째 사진이 경매 메인 리스트의 **대표 노출 이미지**로 자동 안착됩니다.</li>
                <li>최소 1장 이상 등록해야 출품이 승인되며, 최대 5장까지 수용 가능합니다.</li>
                <li>PNG, JPG, WebP 등의 보편적인 이미지 형식을 지원합니다.</li>
              </ul>
            </div>

          </div>

          {/* Section 4: Seller Settlement Account info setup */}
          <div className="space-y-6 pt-4 border-t border-gray-100">
            <h3 className="text-[13px] font-black tracking-wider text-gray-400 uppercase font-mono border-b border-gray-100 pb-2">
              04. 판매자 정산계좌 연동 정보
            </h3>

            <div className="bg-gray-50/60 border border-gray-250/50 rounded-2xl p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Landmark size={18} className="text-gray-900" />
                <p className="text-[13px] font-bold text-gray-900 font-sans">에스크로 정산용 계좌 지정 및 등록</p>
              </div>
              <p className="text-[10px] text-gray-400 leading-normal font-sans">
                구매자가 <strong>구매확정</strong>을 완료한 뒤 낙찰 대금을 실시간으로 정산받을 계좌입니다.
              </p>

              {payoutAccounts.length > 0 && (
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-700 block">등록된 정산계좌 선택</label>
                  <select
                    value={selectedPayoutAccountId}
                    onChange={(e) => setSelectedPayoutAccountId(e.target.value)}
                    className="w-full h-11 bg-white border border-gray-250 rounded-xl px-3.5 text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-gray-205"
                  >
                    {payoutAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.bankName} - {acc.accountNumber} ({acc.accountHolder}) {acc.nickname ? `[${acc.nickname}]` : ''}
                      </option>
                    ))}
                    <option value="new">➕ 새 정산계좌 직접 추가 후 등록</option>
                  </select>
                </div>
              )}

              {selectedPayoutAccountId === 'new' && (
                <div className="space-y-4 pt-2 border-t border-gray-200/50">
                  <p className="text-[10px] font-bold text-gray-800">새 정산 계좌 세부 정보 입력</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase font-sans">
                        정산 은행
                      </label>
                      <select
                        value={newBankName}
                        onChange={(e) => setNewBankName(e.target.value)}
                        className="w-full h-10 bg-white border border-gray-200 rounded-xl px-3 text-xs font-semibold text-gray-950"
                      >
                        {['국민은행', '신한은행', '우리은행', '하나은행', 'IBK기업은행', 'NH농협은행', '카카오뱅크', '토스뱅크', '새마을금고', '우체국'].map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase font-sans">
                        예금주명
                      </label>
                      <input
                        type="text"
                        value={newAccountHolder}
                        onChange={(e) => setNewAccountHolder(e.target.value)}
                        placeholder="예: 홍길동"
                        className="w-full h-10 bg-white border border-gray-200 rounded-xl px-3 text-xs font-bold text-gray-950"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase font-sans">
                        계좌번호 (하이픈 포함 가능)
                      </label>
                      <input
                        type="text"
                        value={newAccountNumber}
                        onChange={(e) => setNewAccountNumber(e.target.value)}
                        placeholder="예: 123-456-789012"
                        className="w-full h-10 bg-white border border-gray-200 rounded-xl px-3 text-xs font-bold font-mono text-gray-950"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase font-sans">
                        계좌 별칭 (선택)
                      </label>
                      <input
                        type="text"
                        value={newAccountNickname}
                        onChange={(e) => setNewAccountNickname(e.target.value)}
                        placeholder="예: 나의 주거래 정산지"
                        className="w-full h-10 bg-white border border-gray-200 rounded-xl px-3 text-xs font-semibold text-gray-950"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Real action submit button */}
          <div className="pt-6 border-t border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="text-left text-xs text-gray-400 max-w-md">
              동물 보호 헌장 준수 및 가품 출품 시 제명 처리 동의로 간주되며, 등록된 상품은 실시간으로 입찰자에게 양도되는 상향식 옥션입니다.
            </div>

            <button
              type="submit"
              className="w-full md:w-auto bg-gray-800 hover:bg-gray-900 active:translate-y-0.5 text-white font-extrabold text-sm px-10 py-4 rounded-2xl cursor-pointer shadow-md transition-all flex items-center gap-2 justify-center"
            >
              <CheckCircle size={18} />
              <span>애장품 안전 출품 완료</span>
            </button>
          </div>

        </form>

      </div>
    </main>
  );
}
