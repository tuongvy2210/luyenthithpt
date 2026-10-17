// Learning Analytics (FR-06/07/08 trong Dac_ta_yeu_cau_AI...): accuracy, topic mastery, hieu qua
// theo do kho, phat hien chu de yeu. BE CHUA co bang topics/diem danh gia nen trang nay tam chay
// tren du lieu mau "on dinh" (sinh tu ten chu de, khong doi moi lan goi) de demo giao dien va lam
// co so API_CONTRACT gui BE - khong phai so lieu hoc tap that cua nguoi dung.
import { topicApi } from './topicApi'

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))

/** Bam chuoi don gian -> so nguyen, dung de sinh % "gia nhu that" nhung on dinh qua cac lan goi */
function seededPercent(seed, min, max) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return min + (h % (max - min + 1))
}

/** Dung nguong rule-based Tang 1 theo dung dac ta (muc 8): <50% uu tien cao, 50-70% can cung co, >=70% duy tri */
function masteryLevel(accuracy) {
  if (accuracy < 50) return { level: 'WEAK', levelLabel: 'Ưu tiên cao' }
  if (accuracy < 70) return { level: 'DEVELOPING', levelLabel: 'Cần củng cố' }
  return { level: 'STRONG', levelLabel: 'Duy trì' }
}

export const analyticsApi = {
  /** Phan tich tong quan 1 mon: accuracy tung chu de + hieu qua theo do kho */
  async overview(subjectCode) {
    await delay()
    const topics = await topicApi.list(subjectCode)
    const topicMastery = topics
      .map((t) => {
        const accuracy = seededPercent(t.name, 20, 96)
        return { topicId: t.id, topicName: t.name, accuracy, ...masteryLevel(accuracy) }
      })
      .sort((a, b) => a.accuracy - b.accuracy)

    const avgAccuracy = topicMastery.length
      ? Math.round(topicMastery.reduce((s, t) => s + t.accuracy, 0) / topicMastery.length)
      : 0

    const difficultyPerformance = [
      { difficulty: 'EASY', label: 'Dễ', accuracy: seededPercent(`${subjectCode}-easy`, 65, 96) },
      { difficulty: 'MEDIUM', label: 'Trung bình', accuracy: seededPercent(`${subjectCode}-medium`, 40, 80) },
      { difficulty: 'HARD', label: 'Khó', accuracy: seededPercent(`${subjectCode}-hard`, 15, 55) },
    ]

    const weakTopics = topicMastery.filter((t) => t.level === 'WEAK')

    return { subjectCode, avgAccuracy, topicMastery, difficultyPerformance, weakTopics }
  },

  /** Rieng danh sach chu de yeu (de dung cho widget nho, khong can tai het overview) */
  async weakTopics(subjectCode) {
    const res = await this.overview(subjectCode)
    return res.weakTopics
  },
}
