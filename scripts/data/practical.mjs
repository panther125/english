import { lesson as L } from './course-helpers.mjs';

export const practicalBase = {
  'practical-greetings': [
    L('见面问候', '用不同时间的问候语开始交谈。', 'hello', '你好', 'Hello, nice to meet you.', '你好，很高兴认识你。', 'morning', '早晨', 'Good morning, everyone.', '大家早上好。'),
    L('一天中的问候', '在下午和晚上礼貌问候。', 'afternoon', '下午', 'I will call you this afternoon.', '我今天下午会给你打电话。', 'evening', '傍晚；晚上', 'Good evening, welcome to our home.', '晚上好，欢迎来到我们家。'),
    L('询问近况', '询问对方近况并回应。', 'how are you', '你好吗', 'How are you today?', '你今天好吗？', 'thanks', '谢谢', 'Thanks, I am doing well.', '谢谢，我很好。'),
    L('介绍与告别', '介绍朋友并自然告别。', 'nice to meet', '很高兴认识', 'It is nice to meet you.', '很高兴认识你。', 'goodbye', '再见', 'Goodbye, and have a safe trip.', '再见，祝你一路平安。'),
  ],
  'practical-restaurant': [
    L('入座点餐', '进入餐厅并开始点餐。', 'menu', '菜单', 'Could we see the menu, please?', '可以给我们看一下菜单吗？', 'order', '点餐；订单', 'We are ready to order now.', '我们现在可以点餐了。'),
    L('饮品与主食', '点饮料和主食。', 'water', '水', 'Could we have two glasses of water?', '可以给我们两杯水吗？', 'bread', '面包', 'The bread is fresh and warm.', '面包新鲜又温热。'),
    L('服务员沟通', '与服务员确认菜品。', 'waiter', '服务员', 'The waiter recommended the fish.', '服务员推荐了鱼。', 'ready', '准备好的', 'Our table is ready now.', '我们的餐桌准备好了。'),
    L('结账离开', '要求账单并付款。', 'bill', '账单', 'Could we have the bill, please?', '可以给我们账单吗？', 'card', '卡', 'Can I pay by card?', '我可以刷卡吗？'),
  ],
  'practical-travel': [
    L('准备出行', '准备票和护照。', 'ticket', '票', 'I bought a train ticket online.', '我在网上买了一张火车票。', 'passport', '护照', 'Please keep your passport in a safe place.', '请把护照放在安全的地方。'),
    L('机场登机', '在机场寻找登机口。', 'airport', '机场', 'We arrived at the airport early.', '我们提前到了机场。', 'gate', '登机口', 'The flight leaves from gate six.', '航班从六号登机口出发。'),
    L('酒店入住', '在酒店办理入住。', 'hotel', '酒店', 'Our hotel is near the station.', '我们的酒店在车站附近。', 'check in', '办理入住', 'We would like to check in now.', '我们现在想办理入住。'),
    L('问路出行', '使用地图询问方向。', 'map', '地图', 'Let us check the map first.', '我们先看一下地图。', 'direction', '方向', 'Could you tell me the direction to the museum?', '你能告诉我博物馆的方向吗？'),
  ],
  'practical-shopping': [
    L('询问价格', '询问商品价格和尺码。', 'price', '价格', 'The price is on the label.', '价格在标签上。', 'size', '尺码', 'Do you have this in a larger size?', '这个有大一点的尺码吗？'),
    L('试穿商品', '试穿服装并确认是否合适。', 'try on', '试穿', 'May I try on this jacket?', '我可以试穿这件夹克吗？', 'fit', '合适', 'The shoes fit very well.', '这双鞋很合脚。'),
    L('优惠与付款', '询问折扣和付款方式。', 'discount', '折扣', 'Is there a student discount?', '有学生折扣吗？', 'cash', '现金', 'Do you accept cash?', '你们收现金吗？'),
    L('收据与退换', '保留收据并办理退换。', 'receipt', '收据', 'Keep the receipt for returns.', '保留收据以便退货。', 'return', '退货；归还', 'I would like to return this shirt.', '我想退掉这件衬衫。'),
  ],
  'practical-workplace': [
    L('会议安排', '确认会议时间和议程。', 'meeting', '会议', 'The meeting starts at nine.', '会议九点开始。', 'agenda', '议程', 'The agenda has three items.', '议程有三项内容。'),
    L('截止日期', '讨论任务和截止日期。', 'deadline', '截止日期', 'The deadline is Friday afternoon.', '截止日期是周五下午。', 'task', '任务', 'I finished my task before lunch.', '我午饭前完成了任务。'),
    L('汇报工作', '向经理汇报进展。', 'report', '报告', 'Please send the report before noon.', '请在中午前发送报告。', 'manager', '经理', 'The manager approved the plan.', '经理批准了计划。'),
    L('邮件协作', '发送邮件并请求回复。', 'email', '电子邮件', 'I sent the email this morning.', '我今天早上发了邮件。', 'reply', '回复', 'Please reply by the end of the day.', '请在今天结束前回复。'),
  ],
  'practical-health': [
    L('健康习惯', '谈论运动和睡眠。', 'exercise', '运动', 'Regular exercise helps me sleep better.', '规律运动让我睡得更好。', 'sleep', '睡眠', 'I need at least seven hours of sleep.', '我需要至少七小时睡眠。'),
    L('健康饮食', '谈论饮食和健康。', 'healthy', '健康的', 'A healthy diet includes fresh vegetables.', '健康饮食包括新鲜蔬菜。', 'diet', '饮食', 'My diet has more fruit now.', '我现在的饮食有更多水果。'),
    L('身体不适', '向医生说明症状。', 'doctor', '医生', 'I have an appointment with the doctor.', '我预约了医生。', 'fever', '发烧', 'The child has a slight fever.', '这个孩子有点发烧。'),
    L('用药休息', '按说明服药并休息。', 'medicine', '药', 'Take the medicine after a meal.', '饭后服药。', 'rest', '休息', 'You should rest for a few days.', '你应该休息几天。'),
  ],
  'practical-emotions': [
    L('开心与兴奋', '表达高兴和兴奋。', 'excited', '兴奋的', 'I am excited about the trip.', '我对这次旅行很兴奋。', 'happy', '快乐的', 'She felt happy after the good news.', '听到好消息后她很快乐。'),
    L('担心与紧张', '表达担忧和紧张。', 'worried', '担心的', 'I am worried about the result.', '我担心结果。', 'nervous', '紧张的', 'He felt nervous before the interview.', '面试前他感到紧张。'),
    L('放松与平静', '描述放松和平静的状态。', 'relaxed', '放松的', 'I feel relaxed after a walk.', '散步后我感到放松。', 'calm', '平静的', 'Try to stay calm and breathe slowly.', '试着保持平静，慢慢呼吸。'),
    L('疲惫与压力', '表达疲惫和压力。', 'tired', '疲惫的', 'I am too tired to go out tonight.', '我太累了，今晚不想出去。', 'stress', '压力', 'Too much stress can affect sleep.', '压力过大会影响睡眠。'),
  ],
  'practical-school': [
    L('课堂学习', '讨论课程和作业。', 'lesson', '课程', 'Today\'s lesson is about daily routines.', '今天的课讲日常作息。', 'homework', '家庭作业', 'I finish my homework before dinner.', '我在晚饭前完成作业。'),
    L('提问与回答', '在课堂上提问和回答。', 'question', '问题', 'I have a question about the text.', '我对课文有一个问题。', 'answer', '回答', 'Please answer in a complete sentence.', '请用完整句子回答。'),
    L('老师与教室', '描述课堂环境。', 'teacher', '教师', 'Our teacher explains every step clearly.', '我们的老师把每一步都讲得很清楚。', 'classroom', '教室', 'The classroom is bright and quiet.', '教室明亮又安静。'),
    L('考试复习', '准备考试并复习重点。', 'exam', '考试', 'The exam covers six units.', '考试涵盖六个单元。', 'review', '复习', 'We review the key points together.', '我们一起复习重点。'),
  ],
  'practical-technology': [
    L('使用设备', '描述设备和屏幕问题。', 'device', '设备', 'Please turn off the device before restarting it.', '重启前请先关闭设备。', 'screen', '屏幕', 'The screen is too bright at night.', '晚上屏幕太亮了。'),
    L('账户安全', '保护账户和密码。', 'password', '密码', 'Use a strong password for every account.', '每个账户都使用强密码。', 'account', '账户', 'I cannot sign in to my account.', '我无法登录账户。'),
    L('线上学习', '使用在线课程和下载资料。', 'online', '在线的', 'The course is available online for free.', '这门课程可以免费在线学习。', 'download', '下载', 'You can download the notes for offline study.', '你可以下载笔记离线学习。'),
    L('更新与重启', '安装更新并重启设备。', 'update', '更新', 'Install the latest update before trying again.', '再次尝试前先安装最新更新。', 'restart', '重启', 'Try to restart the computer first.', '先试着重启电脑。'),
  ],
  'practical-nature': [
    L('天气描述', '描述晴天和多云天气。', 'sunny', '晴朗的', 'It is sunny but not too hot today.', '今天晴朗但不太热。', 'cloudy', '多云的', 'The sky becomes cloudy in the afternoon.', '下午天空变得多云。'),
    L('雨天与风', '描述下雨和有风的天气。', 'rainy', '下雨的', 'It is rainy, so take an umbrella.', '下雨了，带把伞吧。', 'wind', '风', 'The wind is strong near the river.', '河边风很大。'),
    L('季节景色', '描述春季和自然景物。', 'season', '季节', 'Spring is my favorite season.', '春天是我最喜欢的季节。', 'spring', '春天', 'Flowers open everywhere in spring.', '春天到处都开着花。'),
    L('山川自然', '描述河流和山脉。', 'river', '河流', 'We walked along the river after lunch.', '午饭后我们沿着河边散步。', 'mountain', '山', 'The mountain looks beautiful in the morning.', '早晨的山看起来很美。'),
  ],
  'practical-home': [
    L('家中空间', '介绍厨房和卧室。', 'kitchen', '厨房', 'The kitchen is bright in the morning.', '厨房在早晨很明亮。', 'bedroom', '卧室', 'Her bedroom has a large window.', '她的卧室有一扇大窗户。'),
    L('家具摆设', '描述家具和摆放位置。', 'furniture', '家具', 'The furniture in the room is simple and useful.', '房间里的家具简单又实用。', 'sofa', '沙发', 'The cat is sleeping on the sofa.', '猫正在沙发上睡觉。'),
    L('打扫整理', '整理房间并保持整洁。', 'clean', '打扫；干净的', 'We clean the house every Saturday.', '我们每周六打扫房子。', 'tidy', '整洁的；整理', 'Please keep your room tidy.', '请保持房间整洁。'),
    L('家居维修', '报告问题并安排维修。', 'repair', '修理', 'The landlord will repair the door tomorrow.', '房东明天会来修门。', 'door', '门', 'Please close the door quietly.', '请轻轻关门。'),
  ],
  'practical-social': [
    L('发出邀请', '邀请朋友参加活动。', 'invite', '邀请', 'I want to invite you to dinner.', '我想邀请你吃晚饭。', 'weekend', '周末', 'Are you free this weekend?', '这个周末你有空吗？'),
    L('商量计划', '商量见面的时间和地点。', 'plan', '计划', 'Let us make a plan for Saturday.', '我们为周六做个计划吧。', 'meet', '见面', 'We can meet outside the cinema.', '我们可以在电影院外见面。'),
    L('接受或拒绝', '礼貌接受或拒绝邀请。', 'free', '有空的', 'I am free on Friday evening.', '我周五晚上有空。', 'join', '加入；参加', 'Would you like to join us?', '你愿意加入我们吗？'),
    L('感谢与期待', '感谢邀请并表达期待。', 'thank', '感谢', 'Thank you for inviting me.', '谢谢你邀请我。', 'appreciate', '感激', 'I really appreciate your kindness.', '我非常感激你的好意。'),
  ],
};

export const practicalExtensions = {
  'practical-greetings': [
    L('久别重逢', '与很久没见的朋友自然寒暄。', 'reunion', '重逢', 'What a pleasant surprise to see you again!', '再次见到你真是个惊喜！', 'catch up', '叙旧；了解近况', 'Let us meet for coffee and catch up.', '我们约个时间喝咖啡叙叙旧吧。'),
    L('礼貌回应', '回应问候并表达关心。', 'how have you been', '你最近怎么样', 'How have you been since we last met?', '自从上次见面后你怎么样？', 'keep in touch', '保持联系', 'It was good to see you; let us keep in touch.', '见到你真好，我们保持联系吧。'),
    L('介绍他人', '在社交场合介绍朋友。', 'introduce', '介绍', 'May I introduce my colleague, Anna?', '我可以介绍一下我的同事安娜吗？', 'pleasure', '荣幸', 'It is a pleasure to meet you.', '很高兴认识你。'),
    L('结束对话', '自然结束交谈并约定下次见面。', 'take care', '保重', 'Take care, and say hello to your family.', '保重，代我向你的家人问好。', 'see you soon', '回头见', 'I have to go now; see you soon.', '我现在得走了，回头见。'),
  ],
  'practical-restaurant': [
    L('预订座位', '电话预订餐厅座位。', 'reservation', '预订', 'I would like to make a reservation for two.', '我想预订两个人的座位。', 'available', '有空的', 'Are there any tables available at seven?', '七点有空桌吗？'),
    L('询问推荐', '询问服务员推荐菜品。', 'recommend', '推荐', 'What dish would you recommend today?', '您今天推荐哪道菜？', 'special', '特色菜；特别的', 'The soup is today\'s special.', '今天的特色菜是汤。'),
    L('饮食要求', '说明过敏和饮食限制。', 'allergy', '过敏', 'I have an allergy to nuts.', '我对坚果过敏。', 'without', '没有；不含', 'Could I have the salad without cheese?', '可以给我一份不加奶酪的沙拉吗？'),
    L('结账离开', '结账并询问能否刷卡。', 'split', '分开；分摊', 'Could we split the bill, please?', '我们可以分开付账吗？', 'card', '卡', 'Can I pay by card here?', '这里可以刷卡吗？'),
  ],
  'practical-travel': [
    L('确认航班', '在机场确认航班和登机口。', 'boarding pass', '登机牌', 'Please show your boarding pass at the gate.', '请在登机口出示登机牌。', 'gate', '登机口', 'Has the flight to Rome started boarding?', '飞往罗马的航班开始登机了吗？'),
    L('行李托运', '办理行李托运并询问限额。', 'luggage', '行李', 'How much luggage can I check in?', '我可以托运多少行李？', 'overweight', '超重的', 'My suitcase is overweight, so I need to repack.', '我的箱子超重了，需要重新整理。'),
    L('酒店入住', '在前台办理入住并询问早餐。', 'check in', '办理入住', 'We would like to check in now.', '我们现在想办理入住。', 'breakfast', '早餐', 'Is breakfast included in the room price?', '房价包含早餐吗？'),
    L('旅途求助', '迷路或遇到问题时寻求帮助。', 'lost', '迷路的；丢失的', 'Excuse me, I think I am lost.', '打扰一下，我想我迷路了。', 'direction', '方向', 'Could you tell me the direction to the station?', '你能告诉我车站的方向吗？'),
  ],
  'practical-shopping': [
    L('寻找商品', '询问商品位置和库存。', 'section', '区域；部门', 'Which section has winter coats?', '冬季外套在哪个区域？', 'in stock', '有现货', 'Do you have this size in stock?', '这个尺码有现货吗？'),
    L('比较商品', '比较价格、质量和款式。', 'quality', '质量', 'This bag is more expensive but has better quality.', '这个包更贵，但质量更好。', 'style', '款式', 'Do you have the same style in another color?', '这款有别的颜色吗？'),
    L('退换商品', '说明退货或换货原因。', 'return', '退货；归还', 'I would like to return this shirt.', '我想退掉这件衬衫。', 'exchange', '换货', 'Can I exchange it for a larger size?', '我可以换大一号的吗？'),
    L('付款方式', '询问折扣和付款方式。', 'discount', '折扣', 'Is there a discount for students?', '学生有折扣吗？', 'cash', '现金', 'Do you accept cash or only cards?', '你们收现金还是只收卡？'),
  ],
  'practical-workplace': [
    L('安排会议', '确认会议时间和参会人员。', 'meeting', '会议', 'Can we move the meeting to Thursday?', '我们可以把会议改到周四吗？', 'attend', '参加', 'Who will attend the client call?', '谁会参加客户电话会议？'),
    L('汇报进度', '向同事汇报任务进度。', 'update', '更新；进展', 'Could you give us a quick update on the project?', '你能简要汇报一下项目进展吗？', 'on track', '进展顺利', 'The work is still on track for Friday.', '工作仍按计划在周五前完成。'),
    L('请求协作', '请求同事协助或提供资料。', 'assist', '协助', 'Could you assist me with the report?', '你能帮我处理这份报告吗？', 'share', '分享', 'Please share the file with the team.', '请把文件分享给团队。'),
    L('反馈沟通', '提出建设性的工作反馈。', 'feedback', '反馈', 'I appreciate your feedback on the draft.', '感谢你对草稿的反馈。', 'improve', '改进', 'We can improve the process by checking earlier.', '我们可以通过更早检查来改进流程。'),
  ],
  'practical-health': [
    L('描述症状', '向医生说明身体不适。', 'symptom', '症状', 'My main symptom is a sore throat.', '我的主要症状是喉咙痛。', 'since', '自从', 'I have had a headache since yesterday.', '我从昨天开始头痛。'),
    L('预约就诊', '预约医生并确认时间。', 'appointment', '预约', 'I need an appointment with the doctor.', '我需要预约医生。', 'available', '有空的', 'Is the doctor available tomorrow morning?', '医生明天上午有空吗？'),
    L('健康建议', '理解并复述健康建议。', 'advice', '建议', 'The doctor gave me advice about sleep.', '医生给了我关于睡眠的建议。', 'avoid', '避免', 'Avoid heavy meals before bedtime.', '睡前避免吃太多。'),
    L('康复计划', '说明康复期间的生活方式。', 'recover', '康复', 'It may take a week to recover fully.', '完全康复可能需要一周。', 'gentle', '温和的；轻柔的', 'Start with gentle exercise after recovery.', '康复后从温和的运动开始。'),
  ],
  'practical-emotions': [
    L('表达开心', '表达兴奋和高兴的情绪。', 'thrilled', '非常兴奋的', 'I am thrilled to hear the good news.', '听到这个好消息我非常兴奋。', 'proud', '自豪的', 'She felt proud of what the team had achieved.', '她为团队取得的成果感到自豪。'),
    L('表达担忧', '说明担心和紧张的原因。', 'anxious', '焦虑的', 'I feel anxious about the interview.', '我对面试感到焦虑。', 'calm down', '冷静下来', 'Take a breath and try to calm down.', '深呼吸，试着冷静下来。'),
    L('表达失望', '说明失望并寻找解决办法。', 'disappointed', '失望的', 'We were disappointed by the sudden change.', '我们对突然的变化感到失望。', 'expectation', '期望', 'The result did not meet our expectation.', '结果没有达到我们的期望。'),
    L('安慰他人', '安慰朋友并表达支持。', 'comfort', '安慰', 'A few kind words can comfort a worried friend.', '几句暖心的话能安慰忧虑的朋友。', 'support', '支持', 'I am here to support you through this.', '我会在这里支持你度过难关。'),
  ],
  'practical-school': [
    L('课堂提问', '在课堂上礼貌提问。', 'question', '问题', 'I have a question about the second part.', '我对第二部分有一个问题。', 'explain', '解释', 'Could you explain that example again?', '你能再解释一下那个例子吗？'),
    L('小组作业', '分工完成小组项目。', 'task', '任务', 'Each member is responsible for one task.', '每个成员负责一项任务。', 'deadline', '截止日期', 'Let us finish the draft before the deadline.', '我们在截止日期前完成草稿吧。'),
    L('图书馆学习', '在图书馆查找资料和自习。', 'borrow', '借阅', 'I borrowed two books for the essay.', '我为论文借了两本书。', 'quiet', '安静的', 'The study room is quiet in the morning.', '自习室早上很安静。'),
    L('考试复习', '制定复习计划并保持专注。', 'revise', '复习', 'We revise the key points together before the test.', '考试前我们一起复习重点。', 'focus', '专注', 'Short breaks can help you focus longer.', '短暂休息能帮助你更长时间保持专注。'),
    L('校园活动', '询问并参加校园活动。', 'club', '社团', 'The photography club meets every Wednesday.', '摄影社团每周三活动。', 'sign up', '报名', 'You can sign up for the trip online.', '你可以在网上报名参加这次旅行。'),
  ],
  'practical-technology': [
    L('设备问题', '描述设备故障并请求帮助。', 'restart', '重启', 'Try to restart the device before calling support.', '联系客服前先试着重启设备。', 'connection', '连接', 'The internet connection keeps dropping.', '网络连接不断中断。'),
    L('账户安全', '保护账户并设置强密码。', 'account', '账户', 'Use a different password for each account.', '每个账户使用不同密码。', 'verify', '验证', 'The system sent a code to verify your identity.', '系统发送了验证身份的代码。'),
    L('线上学习', '使用在线课程和资料。', 'platform', '平台', 'The course platform saves your progress automatically.', '课程平台会自动保存进度。', 'download', '下载', 'You can download the notes for offline study.', '你可以下载笔记离线学习。'),
    L('技术求助', '清楚描述问题并寻求支持。', 'support', '技术支持', 'Contact support if the problem continues.', '如果问题持续，请联系技术支持。', 'update', '更新', 'Install the latest update before trying again.', '再次尝试前先安装最新更新。'),
  ],
  'practical-nature': [
    L('天气变化', '描述天气变化和出行准备。', 'forecast', '预报', 'The forecast says it will clear up by noon.', '预报说中午前会转晴。', 'shower', '阵雨', 'Take an umbrella in case of a shower.', '带把伞以防阵雨。'),
    L('户外活动', '计划徒步和观察自然。', 'trail', '小路；步道', 'The trail follows the river for three kilometers.', '这条步道沿着河延伸三公里。', 'wildlife', '野生动物', 'We saw local wildlife near the lake.', '我们在湖边看到了当地野生动物。'),
    L('季节景色', '描述季节带来的自然变化。', 'blossom', '花朵；开花', 'The trees are in blossom across the park.', '公园里的树开满了花。', 'harvest', '收获', 'Farmers prepare for the autumn harvest.', '农民们为秋收做准备。'),
    L('环保行动', '说明保护自然的日常行动。', 'litter', '垃圾', 'Please take your litter with you.', '请把垃圾带走。', 'protect', '保护', 'We can protect nature by using less plastic.', '我们可以通过少用塑料来保护自然。'),
  ],
  'practical-home': [
    L('家居维修', '报告家中设施问题并安排维修。', 'leak', '漏水', 'There is a leak under the kitchen sink.', '厨房水槽下面漏水了。', 'repair', '修理', 'The landlord will send someone to repair it.', '房东会派人来修理。'),
    L('整理房间', '整理和清洁房间。', 'tidy', '整理；整洁的', 'Please tidy your room before guests arrive.', '客人来之前请整理好房间。', 'drawer', '抽屉', 'The keys are in the top drawer.', '钥匙在最上面的抽屉里。'),
    L('家电使用', '说明家电使用和节能。', 'appliance', '家电', 'Turn off the appliance when it is not in use.', '不使用时请关闭电器。', 'energy', '能源', 'New appliances can use less energy.', '新家电可以更省电。'),
    L('居家安全', '提醒居家安全和应急事项。', 'smoke alarm', '烟雾报警器', 'Check the smoke alarm once a month.', '每月检查一次烟雾报警器。', 'emergency', '紧急情况', 'Keep an emergency number near the phone.', '把紧急号码放在电话旁。'),
  ],
  'practical-social': [
    L('发出邀请', '邀请朋友参加聚会或活动。', 'invite', '邀请', 'Would you like to join us for dinner on Saturday?', '周六你愿意和我们一起吃晚饭吗？', 'free', '有空的', 'Are you free on Friday evening?', '你周五晚上有空吗？'),
    L('接受与拒绝', '礼貌接受或拒绝邀约。', 'accept', '接受', 'I would love to accept your invitation.', '我很乐意接受你的邀请。', 'another time', '下次', 'I cannot make it today; perhaps another time.', '我今天去不了，下次吧。'),
    L('商量计划', '与朋友商量时间和地点。', 'meet up', '见面', 'Let us meet up outside the cinema.', '我们在电影院外见面吧。', 'arrange', '安排', 'We can arrange the time by message.', '我们可以通过消息安排时间。'),
    L('表达感谢', '活动结束后表达感谢。', 'appreciate', '感激', 'I really appreciate the evening we spent together.', '我很感激我们一起度过的那个晚上。', 'look forward to', '期待', 'I look forward to seeing you again.', '我期待再次见到你。'),
  ],
};
