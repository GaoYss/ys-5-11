<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import StatusBanner from '../components/StatusBanner.vue'
import { useLoyaltyData } from '../stores/useLoyaltyData'
import { TRANSACTION_TYPES, getTransactionTypeInfo } from '../api/loyalty'

const { state, refreshAll, createMember, adjustPoints } = useLoyaltyData()
const form = reactive({ name: '', phone: '', birthday: '2000-01-01' })
const selectedMemberId = ref(null)
const selectedTypes = ref([])
const adjustForm = reactive({ points: 0, note: '人工调整' })
const showAdjustModal = ref(false)

const selectedMember = computed(() => {
  if (!selectedMemberId.value) return null
  return state.members.find((m) => m.id === selectedMemberId.value) || null
})

const memberTransactions = computed(() => {
  if (!selectedMemberId.value) return []
  const all = state.transactions.filter((tx) => tx.member_id === selectedMemberId.value)
  if (selectedTypes.value.length === 0) return all
  return all.filter((tx) => selectedTypes.value.includes(tx.type))
})

function selectMember(memberId) {
  selectedMemberId.value = memberId
  selectedTypes.value = []
}

function closeDetail() {
  selectedMemberId.value = null
}

function toggleType(typeValue) {
  const index = selectedTypes.value.indexOf(typeValue)
  if (index === -1) {
    selectedTypes.value.push(typeValue)
  } else {
    selectedTypes.value.splice(index, 1)
  }
}

function clearFilter() {
  selectedTypes.value = []
}

function openAdjustModal() {
  adjustForm.points = 0
  adjustForm.note = '人工调整'
  showAdjustModal.value = true
}

function closeAdjustModal() {
  showAdjustModal.value = false
}

async function submitAdjust() {
  if (!selectedMember.value) return
  await adjustPoints({
    member_id: selectedMember.value.id,
    points: Number(adjustForm.points),
    note: adjustForm.note || '人工调整'
  })
  closeAdjustModal()
}

onMounted(refreshAll)

async function submitMember() {
  await createMember({ ...form })
  Object.assign(form, { name: '', phone: '', birthday: '2000-01-01' })
}
</script>

<template>
  <section class="view-stack">
    <div class="section-header">
      <div>
        <p class="eyebrow">Members</p>
        <h2>会员管理</h2>
      </div>
      <StatusBanner :error="state.error" :notice="state.notice" :loading="state.loading" />
    </div>

    <div class="members-layout">
      <div class="members-left">
        <form class="panel" @submit.prevent="submitMember">
          <h3>新增会员</h3>
          <label>
            姓名
            <input v-model.trim="form.name" required type="text" />
          </label>
          <label>
            手机号
            <input v-model.trim="form.phone" required type="tel" />
          </label>
          <label>
            生日
            <input v-model="form.birthday" required type="date" />
          </label>
          <button class="primary-button" type="submit">创建会员</button>
        </form>

        <section class="panel">
          <h3>会员列表</h3>
          <div class="member-list">
            <div
              v-for="member in state.members"
              :key="member.id"
              :class="['member-item', { active: member.id === selectedMemberId }]"
              @click="selectMember(member.id)"
            >
              <div class="member-avatar">{{ member.name.charAt(0) }}</div>
              <div class="member-brief">
                <strong>{{ member.name }}</strong>
                <small>{{ member.phone }}</small>
              </div>
              <div class="member-points">
                <span class="points-num">{{ member.points }}</span>
                <small>{{ member.tier_name }}</small>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section v-if="selectedMember" class="panel member-detail">
        <div class="detail-header">
          <div>
            <h3>{{ selectedMember.name }} 的详情</h3>
            <p class="detail-subtitle">
              {{ selectedMember.tier_name }} · {{ selectedMember.phone }} · 生日 {{ selectedMember.birthday }}
            </p>
          </div>
          <button class="close-btn" @click="closeDetail">×</button>
        </div>

        <div class="detail-stats">
          <div class="stat-card">
            <span>当前积分</span>
            <strong>{{ selectedMember.points }}</strong>
          </div>
          <div class="stat-card">
            <span>会员等级</span>
            <strong>{{ selectedMember.tier_name }}</strong>
          </div>
          <div class="stat-card">
            <span>折扣</span>
            <strong>{{ selectedMember.discount_percent ? `${100 - selectedMember.discount_percent}折` : '无' }}</strong>
          </div>
          <div class="stat-card">
            <span>生日赠分</span>
            <strong>+{{ selectedMember.birthday_bonus }}</strong>
          </div>
        </div>

        <div class="detail-actions">
          <button class="primary-button adjust-btn" @click="openAdjustModal">人工调整积分</button>
        </div>

        <div class="transactions-section">
          <div class="section-title-row">
            <h4>积分流水</h4>
            <button v-if="selectedTypes.length > 0" class="clear-filter-btn" @click="clearFilter">
              清除筛选
            </button>
          </div>
          <div class="type-filters">
            <button
              v-for="type in TRANSACTION_TYPES"
              :key="type.value"
              :class="['type-tag', { active: selectedTypes.includes(type.value) }]"
              :style="{ '--tag-color': type.color }"
              type="button"
              @click="toggleType(type.value)"
            >
              {{ type.label }}
            </button>
          </div>
          <div class="list-table">
            <div v-for="tx in memberTransactions" :key="tx.id" class="list-row">
              <div class="tx-info">
                <span class="tx-type" :style="{ color: getTransactionTypeInfo(tx.type).color }">
                  {{ getTransactionTypeInfo(tx.type).label }}
                </span>
                <span>{{ tx.note }}</span>
                <small>{{ tx.created_at }}</small>
              </div>
              <b :class="{ negative: tx.points < 0 }">
                {{ tx.points > 0 ? '+' : '' }}{{ tx.points }}
              </b>
            </div>
            <div v-if="memberTransactions.length === 0" class="empty-state">
              暂无流水记录
            </div>
          </div>
        </div>
      </section>

      <section v-else class="panel member-detail empty-detail">
        <div class="empty-detail-content">
          <p>选择左侧会员查看详情</p>
        </div>
      </section>
    </div>

    <div v-if="showAdjustModal" class="modal-overlay" @click.self="closeAdjustModal">
      <div class="modal-panel">
        <h3>人工调整积分</h3>
        <p class="modal-hint">会员：{{ selectedMember?.name }}（当前 {{ selectedMember?.points }} 积分）</p>
        <label>
          调整积分
          <input v-model.number="adjustForm.points" type="number" placeholder="正数增加，负数扣减" />
        </label>
        <label>
          备注
          <input v-model="adjustForm.note" type="text" placeholder="请输入调整原因" />
        </label>
        <div class="modal-actions">
          <button class="secondary-btn" @click="closeAdjustModal">取消</button>
          <button class="primary-button" @click="submitAdjust">确认调整</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.members-layout {
  display: grid;
  gap: 18px;
  grid-template-columns: 360px minmax(0, 1fr);
}

.members-left {
  display: grid;
  gap: 18px;
}

.member-list {
  display: grid;
  gap: 8px;
  max-height: 520px;
  overflow-y: auto;
}

.member-item {
  align-items: center;
  background: #fbf6ee;
  border-radius: 8px;
  cursor: pointer;
  display: grid;
  gap: 12px;
  grid-template-columns: 40px 1fr auto;
  padding: 10px 12px;
  transition: background 0.15s;
}

.member-item:hover {
  background: #f3ebe0;
}

.member-item.active {
  background: #e8f0e7;
  border: 1px solid #94b894;
}

.member-avatar {
  align-items: center;
  background: #c45f35;
  border-radius: 50%;
  color: #fff;
  display: flex;
  font-weight: 700;
  height: 40px;
  justify-content: center;
  width: 40px;
}

.member-brief {
  display: grid;
  gap: 3px;
}

.member-brief small {
  color: #74695f;
  font-size: 13px;
}

.member-points {
  text-align: right;
}

.points-num {
  color: #2f7d50;
  font-size: 18px;
  font-weight: 700;
}

.member-points small {
  color: #74695f;
  font-size: 12px;
}

.member-detail {
  display: grid;
  gap: 20px;
}

.detail-header {
  align-items: flex-start;
  display: flex;
  justify-content: space-between;
}

.detail-header h3 {
  margin: 0;
}

.detail-subtitle {
  color: #6c6258;
  font-size: 14px;
  margin: 4px 0 0;
}

.close-btn {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 24px;
  line-height: 1;
  padding: 0 6px;
}

.close-btn:hover {
  color: #666;
}

.detail-stats {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.stat-card {
  background: #fbf6ee;
  border-radius: 8px;
  display: grid;
  gap: 4px;
  padding: 14px;
  text-align: center;
}

.stat-card span {
  color: #74695f;
  font-size: 13px;
}

.stat-card strong {
  color: #19312d;
  font-size: 22px;
}

.detail-actions {
  display: flex;
  justify-content: flex-end;
}

.adjust-btn {
  max-width: 180px;
}

.transactions-section {
  border-top: 1px solid #eee3d6;
  padding-top: 16px;
}

.section-title-row {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.section-title-row h4 {
  margin: 0;
}

.clear-filter-btn {
  background: none;
  border: 1px solid #d9cbbb;
  border-radius: 6px;
  color: #6c6258;
  font-size: 13px;
  padding: 5px 10px;
}

.clear-filter-btn:hover {
  background: #f5efe6;
}

.type-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.type-tag {
  background: #f5efe6;
  border: 1px solid #e6dccd;
  border-radius: 20px;
  color: #6c6258;
  font-size: 13px;
  font-weight: 600;
  padding: 5px 12px;
  transition: all 0.2s;
}

.type-tag:hover {
  background: #ece4d7;
}

.type-tag.active {
  background: var(--tag-color);
  border-color: var(--tag-color);
  color: #fff;
}

.tx-info {
  display: grid;
  gap: 3px;
}

.tx-type {
  font-size: 12px;
  font-weight: 700;
}

.list-row small {
  color: #a09488;
  font-size: 12px;
}

.empty-state {
  color: #a09488;
  padding: 24px;
  text-align: center;
}

.empty-detail {
  align-items: center;
  display: flex;
  justify-content: center;
  min-height: 400px;
}

.empty-detail-content {
  color: #a09488;
  text-align: center;
}

.modal-overlay {
  align-items: center;
  background: rgba(25, 49, 45, 0.5);
  bottom: 0;
  display: flex;
  justify-content: center;
  left: 0;
  position: fixed;
  right: 0;
  top: 0;
  z-index: 100;
}

.modal-panel {
  background: #fffdf8;
  border-radius: 10px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
  display: grid;
  gap: 14px;
  max-width: 400px;
  padding: 24px;
  width: 90%;
}

.modal-panel h3 {
  margin: 0;
}

.modal-hint {
  color: #6c6258;
  font-size: 14px;
  margin: 0;
}

.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 6px;
}

.secondary-btn {
  background: #f5efe6;
  border: 1px solid #d9cbbb;
  border-radius: 8px;
  color: #6c6258;
  font-weight: 600;
  min-height: 42px;
  padding: 10px 16px;
}

.secondary-btn:hover {
  background: #ece4d7;
}

@media (max-width: 980px) {
  .members-layout {
    grid-template-columns: 1fr;
  }

  .detail-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
