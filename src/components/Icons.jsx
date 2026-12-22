const S = ({ children, size = 22, sw = 1.9, fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const IHome = (p) => <S {...p}><path d="M3.5 10.5 12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z" /></S>
export const ICart = (p) => <S {...p}><path d="M3 4h2.2l2.3 10.6a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></S>
export const IHeart = ({ on, ...p }) => <S {...p} fill={on ? 'currentColor' : 'none'}><path d="M12 20s-7.2-4.4-9.1-9C1.5 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.6 1.1-1.5 2.7-2.6 4.7-2.6 3.3 0 5.8 3.1 4.4 6.5-1.9 4.6-9.1 9-9.1 9z" /></S>
export const IUser = (p) => <S {...p}><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" /></S>
export const IBell = (p) => <S {...p}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 21h4" /></S>
export const ISearch = (p) => <S {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></S>
export const IFilter = (p) => <S {...p}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></S>
export const IBack = (p) => <S {...p} sw={2.2}><path d="M15 5l-7 7 7 7" /></S>
export const IPlus = (p) => <S {...p} sw={2.2}><path d="M12 6v12M6 12h12" /></S>
export const IMinus = (p) => <S {...p} sw={2.2}><path d="M6 12h12" /></S>
export const IReceipt = (p) => <S {...p}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></S>
export const ICheck = (p) => <S {...p} sw={2.6}><path d="m5 12.5 4.5 4.5L19 7.5" /></S>
export const IClock = (p) => <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></S>
export const IPin = (p) => <S {...p}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></S>
export const ICup = (p) => <S {...p}><path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5" /></S>
export const IImage = (p) => <S {...p}><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m4 17 4.5-4.5 3.5 3.5 2.5-2.5 5 5" /></S>
export const IUpload = (p) => <S {...p}><path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5" /><path d="M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></S>
export const ITrash = (p) => <S {...p}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-12.5" /></S>
export const IClose = (p) => <S {...p} sw={2.2}><path d="M6 6l12 12M18 6 6 18" /></S>
export const INext = (p) => <S {...p} sw={2.2}><path d="M9 5l7 7-7 7" /></S>
