import { http } from './http'

function buildQuery(params) {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((v) => searchParams.append(key, v))
    } else {
      searchParams.append(key, value)
    }
  })
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export const loyaltyApi = {
  dashboard: () => http.get('/members/dashboard'),
  members: () => http.get('/members'),
  member: (id) => http.get(`/members/${id}`),
  memberTransactions: (memberId, params = {}) =>
    http.get(`/members/${memberId}/transactions${buildQuery(params)}`),
  createMember: (payload) => http.post('/members', payload),
  rules: () => http.get('/points/rules'),
  earnPoints: (payload) => http.post('/points/earn', payload),
  adjustPoints: (payload) => http.post('/points/adjust', payload),
  transactions: (params = {}) => http.get(`/points/transactions${buildQuery(params)}`),
  gifts: () => http.get('/gifts'),
  redeemGift: (payload) => http.post('/gifts/redeem', payload),
  tiers: () => http.get('/tiers'),
  vouchers: () => http.get('/vouchers'),
  issueBirthdayVouchers: () => http.post('/vouchers/birthday/issue', {})
}

export const TRANSACTION_TYPES = [
  { value: 'earn', label: '消费', color: '#22c55e' },
  { value: 'redeem', label: '兑换', color: '#ef4444' },
  { value: 'birthday', label: '生日', color: '#f59e0b' },
  { value: 'manual', label: '人工调整', color: '#8b5cf6' }
]

export function getTransactionTypeInfo(type) {
  return TRANSACTION_TYPES.find((t) => t.value === type) || { label: type, color: '#6b7280' }
}
