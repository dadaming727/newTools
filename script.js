// 日历应用核心功能
class CalendarApp {
    constructor() {
        this.currentDate = new Date();
        this.events = this.loadEvents();
        this.editingEventId = null;
        this.filterType = 'today'; // 默认筛选今日事项
        this.init();
    }

    // 初始化应用
    init() {
        this.bindEvents();
        this.renderCalendar();
        this.updateStatistics();
    }

    // 绑定事件监听器
    bindEvents() {
        // Tab切换
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                this.switchTab(e.target.closest('.nav-item').dataset.tab);
            });
        });

        // 月份切换
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });

        // 回到当天（日历页面）
        document.getElementById('todayBtn').addEventListener('click', () => {
            this.currentDate = new Date();
            this.renderCalendar();
        });

        // 回到当天（统计页面）
        document.getElementById('todayBtnStat').addEventListener('click', () => {
            this.filterType = 'today';
            this.updateStatistics();
        });

        // 清除数据按钮（日历页面）
        document.getElementById('clearData').addEventListener('click', () => {
            this.clearData();
        });

        // 清除数据按钮（统计页面）
        document.getElementById('clearDataStat').addEventListener('click', () => {
            this.clearData();
        });

        // 统计卡片点击事件
        document.getElementById('todayCard').addEventListener('click', () => {
            this.filterType = 'today';
            this.updateStatistics();
        });

        document.getElementById('totalCard').addEventListener('click', () => {
            this.filterType = 'total';
            this.updateStatistics();
        });

        // 模态框事件
        const modal = document.getElementById('eventModal');
        const closeBtn = modal.querySelector('.close');
        const cancelBtn = modal.querySelector('.cancel-btn');

        closeBtn.addEventListener('click', () => this.closeModal());
        cancelBtn.addEventListener('click', () => this.closeModal());

        // 点击模态框外部关闭
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // 表单提交
        document.getElementById('eventForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEvent();
        });
    }

    // 清除数据方法
    clearData() {
        if (confirm('确定要清除所有数据吗？')) {
            localStorage.removeItem('calendarEvents');
            this.events = [];
            this.renderCalendar();
            this.updateStatistics();
            alert('数据已清除');
        }
    }

    // 切换Tab
    switchTab(tabName) {
        // 更新导航状态
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // 更新内容显示
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // 如果切换到统计页面，更新统计数据
        if (tabName === 'statistics') {
            this.updateStatistics();
        }
    }

    // 渲染日历
    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();

        // 更新当前月份显示
        const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', 
                           '七月', '八月', '九月', '十月', '十一月', '十二月'];
        document.getElementById('currentMonth').textContent = `${year}年${monthNames[month]}`;

        // 获取月份第一天和最后一天
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());

        const daysGrid = document.getElementById('daysGrid');
        daysGrid.innerHTML = '';

        // 生成42天的日历网格（6行7列）
        for (let i = 0; i < 42; i++) {
            const cellDate = new Date(startDate);
            cellDate.setDate(startDate.getDate() + i);
            
            const dayElement = this.createDayElement(cellDate, month);
            daysGrid.appendChild(dayElement);
        }
    }

    // 创建日历天单元格
    createDayElement(date, currentMonth) {
        const dayElement = document.createElement('div');
        dayElement.className = 'day';
        
        // 检查是否为当前月
        if (date.getMonth() !== currentMonth) {
            dayElement.classList.add('other-month');
        }
        
        // 检查是否为今天
        const today = new Date();
        if (date.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }

        // 添加日期数字
        const dayNumber = document.createElement('div');
        dayNumber.className = 'day-number';
        dayNumber.textContent = date.getDate();
        dayElement.appendChild(dayNumber);

        // 添加事项列表
        const eventsList = document.createElement('div');
        eventsList.className = 'day-events';
        
        // 获取当天的事项
        const dayEvents = this.getEventsForDate(date);
        dayEvents.forEach(event => {
            const eventContainer = document.createElement('div');
            eventContainer.className = 'event-wrapper';
            
            const eventElement = document.createElement('div');
            // 根据优先级设置不同颜色
            const priorityClass = event.priority ? `event-${event.priority}` : 'event-medium';
            const completedClass = event.completed ? 'event-completed' : '';
            eventElement.className = `event ${priorityClass} ${completedClass}`;
            eventElement.textContent = event.title;
            
            // 如果事项已完成，添加完成标签
            if (event.completed) {
                const completedTag = document.createElement('span');
                completedTag.className = 'event-completed-tag';
                completedTag.textContent = '已完成';
                eventContainer.appendChild(completedTag);
            }
            
            eventContainer.appendChild(eventElement);
            eventsList.appendChild(eventContainer);
        });
        
        dayElement.appendChild(eventsList);

        // 添加点击事件，打开添加事项模态框
        dayElement.addEventListener('click', () => {
            // 确保传递的日期对象包含正确的年份
            this.openAddEventModal(date);
        });

        return dayElement;
    }

    // 获取指定日期的事项（按优先级排序）
    getEventsForDate(date) {
        // 使用与添加事项时相同的日期格式
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        
        return this.events
            .filter(event => event.date === dateStr)
            .sort((a, b) => {
                // 按优先级降序排序
                const priorityDiff = (priorityOrder[b.priority || 'medium'] || 2) - 
                                    (priorityOrder[a.priority || 'medium'] || 2);
                if (priorityDiff !== 0) {
                    return priorityDiff;
                }
                // 优先级相同时，按创建时间排序
                return (a.createdAt || 0) - (b.createdAt || 0);
            });
    }

    // 打开添加事项模态框
    openAddEventModal(date) {
        this.editingEventId = null;
        document.getElementById('modalTitle').textContent = '添加事项';
        // 确保使用正确的年份（当前年份）
        const currentYear = new Date().getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const dateStr = `${currentYear}-${month}-${day}`;
        document.getElementById('eventDate').value = dateStr;
        document.getElementById('eventTitle').value = '';
        document.getElementById('eventDesc').value = '';
        // 设置默认优先级为中
        document.getElementById('eventPriority').value = 'medium';
        document.getElementById('eventModal').classList.add('active');
    }

    // 打开编辑事项模态框
    openEditEventModal(eventId) {
        const event = this.events.find(e => e.id === eventId);
        if (event) {
            this.editingEventId = eventId;
            document.getElementById('modalTitle').textContent = '编辑事项';
            document.getElementById('eventDate').value = event.date;
            document.getElementById('eventTitle').value = event.title;
            document.getElementById('eventDesc').value = event.description;
            document.getElementById('eventPriority').value = event.priority || 'medium';
            document.getElementById('eventModal').classList.add('active');
        }
    }

    // 关闭模态框
    closeModal() {
        document.getElementById('eventModal').classList.remove('active');
        this.editingEventId = null;
    }

    // 获取当前日期字符串（YYYY-MM-DD）
    getCurrentDateString() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // 保存事项
    saveEvent() {
        const date = document.getElementById('eventDate').value;
        const title = document.getElementById('eventTitle').value;
        const description = document.getElementById('eventDesc').value;
        const priority = document.getElementById('eventPriority').value;

        // 调试：检查日期格式
        console.log('保存事项日期:', date);

        if (this.editingEventId) {
            // 更新现有事项
            const eventIndex = this.events.findIndex(e => e.id === this.editingEventId);
            if (eventIndex !== -1) {
                this.events[eventIndex] = {
                    ...this.events[eventIndex],
                    date,
                    title,
                    description,
                    priority
                    // 完成状态只能通过滑动开关修改，这里不做改变
                };
            }
        } else {
            // 添加新事项，默认未完成
            const newEvent = {
                id: Date.now().toString(),
                date,
                title,
                description,
                priority,
                completed: false, // 默认未完成
                completedAt: null, // 默认无完成时间
                createdAt: Date.now()
            };
            this.events.push(newEvent);
        }

        this.saveEvents();
        this.renderCalendar();
        this.updateStatistics();
        this.closeModal();
    }

    // 删除事项
    deleteEvent(eventId) {
        if (confirm('确定要删除这个事项吗？')) {
            this.events = this.events.filter(e => e.id !== eventId);
            this.saveEvents();
            this.renderCalendar();
            this.updateStatistics();
        }
    }

    // 更新统计数据
    updateStatistics() {
        const totalEvents = this.events.length;
        // 使用当前本地日期进行统计
        const today = this.getCurrentDateString();
        
        const todayEvents = this.events.filter(event => {
            return event.date === today;
        }).length;

        document.getElementById('todayEvents').textContent = todayEvents;
        document.getElementById('totalEvents').textContent = totalEvents;

        // 更新统计卡片的激活状态
        const todayCard = document.getElementById('todayCard');
        const totalCard = document.getElementById('totalCard');
        
        // 移除所有激活状态
        todayCard.classList.remove('active');
        totalCard.classList.remove('active');
        
        // 根据筛选类型添加激活状态
        if (this.filterType === 'today') {
            todayCard.classList.add('active');
        } else {
            totalCard.classList.add('active');
        }

        this.renderEventsList();
    }

    // 获取当前本地日期字符串（YYYY-MM-DD）
    getCurrentDateString() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // 渲染事项列表
    renderEventsList() {
        const container = document.getElementById('eventsContainer');
        container.innerHTML = '';
        const eventsTitle = document.getElementById('eventsTitle');

        // 根据筛选类型过滤事项
        let filteredEvents = [...this.events];
        if (this.filterType === 'today') {
            const today = this.getCurrentDateString();
            filteredEvents = this.events.filter(event => event.date === today);
            eventsTitle.textContent = '今日事项';
        } else {
            eventsTitle.textContent = '所有事项';
        }

        if (filteredEvents.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">暂无事项</div>';
            return;
        }

        const priorityOrder = { high: 3, medium: 2, low: 1 };
        // 按日期和优先级排序事项
        const sortedEvents = [...filteredEvents].sort((a, b) => {
            // 先按日期排序
            if (a.date !== b.date) {
                return a.date.localeCompare(b.date);
            }
            // 同日期按优先级降序排序
            const priorityDiff = (priorityOrder[b.priority || 'medium'] || 2) - 
                                (priorityOrder[a.priority || 'medium'] || 2);
            if (priorityDiff !== 0) {
                return priorityDiff;
            }
            // 同优先级按创建时间排序
            return (a.createdAt || 0) - (b.createdAt || 0);
        });

        // 渲染每个事项
            sortedEvents.forEach(event => {
                const eventItem = document.createElement('div');
                // 根据优先级添加不同的左边颜色
                const priorityClass = event.priority ? `event-item-${event.priority}` : 'event-item-medium';
                const completedClass = event.completed ? 'event-item-completed' : '';
                eventItem.className = `event-item ${priorityClass} ${completedClass}`;
                
                // 左侧操作区域（包含完成开关）
                const leftActions = document.createElement('div');
                leftActions.className = 'left-actions';
                
                // 添加滑动开关到左侧
                const toggleLabel = document.createElement('label');
                toggleLabel.className = 'toggle-switch';
                toggleLabel.innerHTML = `
                    <input type="checkbox" class="toggle-input" ${event.completed ? 'checked' : ''} data-event-id="${event.id}">
                    <span class="toggle-slider"></span>
                `;
                
                leftActions.appendChild(toggleLabel);
                
                // 事件内容容器
                const eventContent = document.createElement('div');
                eventContent.className = 'event-content';
                
                // 标题和完成状态标签容器
                const titleRow = document.createElement('div');
                titleRow.className = 'event-title-row';
                
                const eventTitle = document.createElement('h4');
                eventTitle.className = 'event-item-title';
                eventTitle.textContent = event.title;
                if (event.completed) {
                    eventTitle.style.textDecoration = 'line-through';
                    eventTitle.style.opacity = '0.7';
                }
                titleRow.appendChild(eventTitle);
                
                // 如果事项已完成，添加完成标签
                if (event.completed) {
                    const completedTag = document.createElement('span');
                    completedTag.className = 'stat-completed-tag';
                    completedTag.textContent = '已完成';
                    titleRow.appendChild(completedTag);
                }
                
                // 日期和时间
                const metaInfo = document.createElement('div');
                metaInfo.className = 'event-meta';
                
                const eventDate = document.createElement('span');
                eventDate.className = 'event-date';
                eventDate.textContent = event.date;
                metaInfo.appendChild(eventDate);
                
                // 描述
                if (event.description) {
                    const eventDesc = document.createElement('div');
                    eventDesc.className = 'event-desc';
                    eventDesc.textContent = event.description;
                    eventContent.appendChild(eventDesc);
                }
                
                // 添加完成时间（如果事项已完成）
                if (event.completed && event.completedAt) {
                    const completedTime = document.createElement('div');
                    completedTime.className = 'completed-time';
                    // 格式化完成时间
                    const timeStr = new Date(event.completedAt).toLocaleString('zh-CN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    completedTime.textContent = `完成时间：${timeStr}`;
                    eventContent.appendChild(completedTime);
                }
                
                // 添加内容到事件内容容器
                eventContent.appendChild(titleRow);
                eventContent.appendChild(metaInfo);
                
                // 右侧操作区域（编辑和删除按钮）
                const rightActions = document.createElement('div');
                rightActions.className = 'right-actions';
                
                const editBtn = document.createElement('button');
                editBtn.className = 'action-btn edit-btn';
                editBtn.innerHTML = '✏️';
                editBtn.title = '编辑';
                editBtn.addEventListener('click', () => this.openEditEventModal(event.id));
                rightActions.appendChild(editBtn);
                
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'action-btn delete-btn';
                deleteBtn.innerHTML = '🗑️';
                deleteBtn.title = '删除';
                deleteBtn.addEventListener('click', () => this.deleteEvent(event.id));
                rightActions.appendChild(deleteBtn);
                
                // 组合事件项
                eventItem.appendChild(leftActions);
                eventItem.appendChild(eventContent);
                eventItem.appendChild(rightActions);
                
                container.appendChild(eventItem);
            });
        
        // 移除旧的事件监听器，防止重复绑定
        document.querySelectorAll('.toggle-input').forEach(toggle => {
            toggle.removeEventListener('change', this.handleToggleChange.bind(this));
        });
        
        // 添加新的事件监听器
        document.querySelectorAll('.toggle-input').forEach(toggle => {
            toggle.addEventListener('change', this.handleToggleChange.bind(this));
        });
    }



    // 滑动开关变化处理
    handleToggleChange(e) {
        const eventId = e.target.dataset.eventId;
        const completed = e.target.checked;
        this.toggleEventCompleted(eventId, completed);
    }

    // 切换事项完成状态
    toggleEventCompleted(eventId, completed) {
        const eventIndex = this.events.findIndex(e => e.id === eventId);
        if (eventIndex !== -1) {
            const event = this.events[eventIndex];
            this.events[eventIndex] = {
                ...event,
                completed,
                // 如果从未完成变为已完成，记录完成时间点；如果从已完成变为未完成，移除完成时间
                completedAt: completed ? Date.now() : null
            };
            
            this.saveEvents();
            this.renderCalendar();
            this.updateStatistics();
        }
    }

    // 保存事项到本地存储
    saveEvents() {
        localStorage.setItem('calendarEvents', JSON.stringify(this.events));
    }

    // 从本地存储加载事项
    loadEvents() {
        const stored = localStorage.getItem('calendarEvents');
        return stored ? JSON.parse(stored) : [];
    }
}

// 美食转盘决策器功能
class FoodDecider {
    constructor() {
        // 初始化更真实的美食选项，每个颜色对应一个美食
        this.options = [
            '火锅', '烧烤', '麻辣烫', '汉堡', '面条',
            '米饭', '寿司', '披萨', '炸鸡', '拉面',
            '炒菜', '烤肉', '烤鱼', '干锅', '冒菜',
            '奶茶', '咖啡', '果汁', '冰淇淋', '蛋糕'
        ];
        // 初始历史记录为空
        this.history = [];
        this.isSpinning = false;
        this.init();
    }

    // 初始化应用
    init() {
        this.renderWheel();
        this.renderOptions();
        this.renderHistory();
        this.bindEvents();
    }

    // 绑定事件监听器
    bindEvents() {
        // 开始转动按钮
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startSpin();
        });

        // 重置按钮
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetWheel();
        });

        // 添加选项按钮
        document.getElementById('addOptionBtn').addEventListener('click', () => {
            this.addOption();
        });

        // 回车键添加选项
        document.getElementById('foodInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addOption();
            }
        });

        // 移除选项事件（委托）
        document.getElementById('optionsList').addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-option')) {
                const optionItem = e.target.closest('.option-item');
                if (optionItem) {
                    const foodName = optionItem.textContent.replace(' ×', '');
                    this.removeOption(foodName);
                }
            }
        });

        // 清除历史记录按钮事件
        document.getElementById('clearHistoryBtn').addEventListener('click', () => {
            this.clearHistory();
        });

        // 中心按钮点击事件
        document.querySelector('.wheel-center').addEventListener('click', () => {
            this.startSpin();
        });
    }

    // 渲染转盘
    renderWheel() {
        const sectorsContainer = document.getElementById('wheelSectors');
        sectorsContainer.innerHTML = '';
        
        const sectorCount = this.options.length;
        if (sectorCount === 0) return;
        
        const anglePerSector = 360 / sectorCount;
        
        this.options.forEach((option, index) => {
            const sector = document.createElement('div');
            sector.className = `wheel-sector wheel-color-${index % 20}`;
            
            // 设置扇形的旋转和样式
            sector.style.transform = `rotate(${index * anglePerSector}deg)`;
            
            // 创建扇形内的文字元素
            const sectorText = document.createElement('div');
            sectorText.className = 'sector-text';
            sectorText.textContent = option;
            
            // 调整文字的旋转，使其始终朝上
            const textRotation = anglePerSector / 2;
            sectorText.style.transform = `rotate(${textRotation}deg) translateY(-60px)`;
            
            sector.appendChild(sectorText);
            sectorsContainer.appendChild(sector);
        });
    }

    // 渲染选项列表
    renderOptions() {
        const optionsList = document.getElementById('optionsList');
        optionsList.innerHTML = '';
        
        this.options.forEach(option => {
            const optionItem = document.createElement('span');
            optionItem.className = 'option-item';
            optionItem.innerHTML = `${option} <span class="remove-option">×</span>`;
            optionsList.appendChild(optionItem);
        });
        
        // 更新提示信息
        document.querySelector('.option-hint').textContent = `当前 ${this.options.length} 个选项，最多支持 20 个`;
    }

    // 渲染历史记录
    renderHistory() {
        const historyList = document.getElementById('historyList');
        historyList.innerHTML = '';
        
        if (this.history.length === 0) {
            // 显示空历史记录提示
            const emptyHistory = document.createElement('div');
            emptyHistory.className = 'empty-history';
            emptyHistory.textContent = '暂无历史记录';
            historyList.appendChild(emptyHistory);
        } else {
            // 渲染历史记录列表
            this.history.forEach(item => {
                const historyItem = document.createElement('div');
                historyItem.className = 'history-item';
                historyItem.innerHTML = `
                    <span class="food-name">${item.food}</span>
                    <span class="food-time">${item.time}</span>
                `;
                historyList.appendChild(historyItem);
            });
        }
    }

    // 开始转动转盘
    startSpin() {
        if (this.isSpinning || this.options.length === 0) return;
        
        this.isSpinning = true;
        const wheel = document.getElementById('wheelSectors');
        
        // 重置转盘状态，确保每次转动都能从初始状态开始
        wheel.style.transition = 'none';
        wheel.style.transform = 'rotate(0deg)';
        
        // 强制重排，确保重置生效
        wheel.offsetHeight;
        
        // 随机选择一个结果
        const randomIndex = Math.floor(Math.random() * this.options.length);
        
        // 增加转动角度，确保每次转动至少5圈以上，产生明显的转动效果
        const baseAngle = 360 * 5; // 5圈
        const randomExtraAngle = Math.random() * 360; // 随机额外角度
        const anglePerSector = 360 / this.options.length;
        const finalAngle = baseAngle + randomExtraAngle + (360 - (randomIndex * anglePerSector));
        
        // 设置动画
        wheel.style.transition = 'transform 3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        wheel.style.transform = `rotate(${finalAngle}deg)`;
        
        // 禁用按钮
        document.getElementById('startBtn').disabled = true;
        
        // 3秒后显示结果
        setTimeout(() => {
            this.showResult(randomIndex);
        }, 3000);
    }

    // 显示结果
    showResult(index) {
        const result = this.options[index];
        document.getElementById('foodResult').textContent = result;
        
        // 添加到历史记录
        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        this.history.unshift({ food: result, time: timeStr });
        
        // 最多保存10条历史记录
        if (this.history.length > 10) {
            this.history.pop();
        }
        
        // 更新历史记录显示
        this.renderHistory();
        
        // 恢复按钮状态
        this.isSpinning = false;
        document.getElementById('startBtn').disabled = false;
    }

    // 重置转盘
    resetWheel() {
        if (this.isSpinning) return;
        
        const wheel = document.getElementById('wheelSectors');
        wheel.style.transition = 'transform 0.5s ease';
        wheel.style.transform = 'rotate(0deg)';
        
        // 重置结果
        document.getElementById('foodResult').textContent = '面条';
    }

    // 添加选项
    addOption() {
        const input = document.getElementById('foodInput');
        const foodName = input.value.trim();
        
        if (!foodName) return;
        
        // 检查选项数量
        if (this.options.length >= 20) {
            alert('最多支持20个选项');
            return;
        }
        
        // 检查是否已存在
        if (this.options.includes(foodName)) {
            alert('该选项已存在');
            return;
        }
        
        // 添加选项
        this.options.push(foodName);
        input.value = '';
        
        // 更新转盘和选项列表
        this.renderWheel();
        this.renderOptions();
    }

    // 移除选项
    removeOption(foodName) {
        const index = this.options.indexOf(foodName);
        if (index !== -1) {
            this.options.splice(index, 1);
            this.renderWheel();
            this.renderOptions();
        }
    }

    // 清除历史记录
    clearHistory() {
        if (confirm('确定要清除所有历史记录吗？')) {
            this.history = [];
            this.renderHistory();
        }
    }
}

// JSON处理工具功能
class JsonTool {
    constructor() {
        this.init();
    }

    // 初始化应用
    init() {
        this.bindEvents();
    }

    // 绑定事件监听器
    bindEvents() {
        // 格式化按钮
        document.getElementById('formatBtn').addEventListener('click', () => {
            this.formatJson();
        });

        // 压缩按钮
        document.getElementById('minifyBtn').addEventListener('click', () => {
            this.minifyJson();
        });

        // 生成Java Entity按钮
        document.getElementById('generateEntityBtn').addEventListener('click', () => {
            this.generateJavaEntity();
        });

        // 加载示例按钮
        document.getElementById('addExampleBtn').addEventListener('click', () => {
            this.loadExample();
        });

        // 清空按钮
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clear();
        });

        // 复制结果按钮
        document.getElementById('copyBtn').addEventListener('click', () => {
            this.copyResult();
        });
    }

    // 格式化JSON
    formatJson() {
        const input = document.getElementById('jsonInput').value.trim();
        if (!input) {
            alert('请输入JSON数据');
            return;
        }

        try {
            const parsed = JSON.parse(input);
            const formatted = JSON.stringify(parsed, null, 2);
            document.getElementById('jsonOutput').value = formatted;
        } catch (error) {
            alert('JSON格式错误: ' + error.message);
        }
    }

    // 压缩JSON
    minifyJson() {
        const input = document.getElementById('jsonInput').value.trim();
        if (!input) {
            alert('请输入JSON数据');
            return;
        }

        try {
            const parsed = JSON.parse(input);
            const minified = JSON.stringify(parsed);
            document.getElementById('jsonOutput').value = minified;
        } catch (error) {
            alert('JSON格式错误: ' + error.message);
        }
    }

    // 生成Java Entity
    generateJavaEntity() {
        const input = document.getElementById('jsonInput').value.trim();
        if (!input) {
            alert('请输入JSON数据');
            return;
        }

        try {
            const parsed = JSON.parse(input);
            const entity = this.convertJsonToJavaEntity(parsed, 'EntityName');
            document.getElementById('jsonOutput').value = entity;
        } catch (error) {
            alert('JSON格式错误: ' + error.message);
        }
    }

    // 将JSON转换为Java Entity
    convertJsonToJavaEntity(json, className) {
        let entity = `public class ${className} {\n`;
        
        // 遍历JSON属性
        for (const [key, value] of Object.entries(json)) {
            const javaType = this.getJavaType(value);
            entity += `    private ${javaType} ${this.camelCase(key)};\n`;
        }
        
        entity += '\n';
        
        // 添加getter和setter
        for (const [key, value] of Object.entries(json)) {
            const javaType = this.getJavaType(value);
            const fieldName = this.camelCase(key);
            const capitalizedField = fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
            
            entity += `    public ${javaType} get${capitalizedField}() {\n`;
            entity += `        return ${fieldName};\n`;
            entity += `    }\n\n`;
            
            entity += `    public void set${capitalizedField}(${javaType} ${fieldName}) {\n`;
            entity += `        this.${fieldName} = ${fieldName};\n`;
            entity += `    }\n\n`;
        }
        
        entity += '}';
        return entity;
    }

    // 获取Java类型
    getJavaType(value) {
        const type = typeof value;
        if (type === 'string') return 'String';
        if (type === 'number') {
            return Number.isInteger(value) ? 'int' : 'double';
        }
        if (type === 'boolean') return 'boolean';
        if (value === null) return 'Object';
        if (Array.isArray(value)) return 'List<Object>';
        if (type === 'object') return 'Object';
        return 'Object';
    }

    // 转换为驼峰命名
    camelCase(str) {
        return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    }

    // 加载示例
    loadExample() {
        const exampleJson = {
            "project": "Ten Application",
            "version": 1,
            "features": ["HTML5", "TailwindCSS", "glassmorphism"],
            "author": {
                "name": "User",
                "role": "Developer"
            },
            "isActive": true,
            "nullValue": null
        };
        
        document.getElementById('jsonInput').value = JSON.stringify(exampleJson, null, 2);
        document.getElementById('jsonOutput').value = '';
    }

    // 清空输入输出
    clear() {
        document.getElementById('jsonInput').value = '';
        document.getElementById('jsonOutput').value = '';
    }

    // 复制结果
    copyResult() {
        const output = document.getElementById('jsonOutput');
        output.select();
        output.setSelectionRange(0, 99999);
        
        try {
            document.execCommand('copy');
            alert('复制成功！');
        } catch (error) {
            alert('复制失败: ' + error.message);
        }
    }
}

// 时间戳处理工具功能
class TimestampTool {
    constructor() {
        this.history = this.loadHistory();
        this.init();
    }

    // 初始化应用
    init() {
        this.updateCurrentTimestamp();
        this.bindEvents();
        this.renderHistory();
        setInterval(() => this.updateCurrentTimestamp(), 1000); // 每秒更新一次当前时间戳
    }

    // 绑定事件监听器
    bindEvents() {
        // 复制当前时间戳
        document.getElementById('copyCurrentMilliseconds').addEventListener('click', () => {
            this.copyToClipboard(document.getElementById('currentMilliseconds').value);
        });

        document.getElementById('copyCurrentSeconds').addEventListener('click', () => {
            this.copyToClipboard(document.getElementById('currentSeconds').value);
        });

        // 转换标签页切换
        document.querySelectorAll('.conversion-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchConversionTab(e.target.dataset.tab);
            });
        });

        // 使用当前时间戳
        document.getElementById('useCurrentTimestamp').addEventListener('click', () => {
            document.getElementById('timestampInput').value = Date.now();
        });

        // 使用当前日期时间
        document.getElementById('useCurrentDatetime').addEventListener('click', () => {
            const now = new Date();
            const formatted = now.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm
            document.getElementById('datetimeInput').value = formatted;
        });

        // 转换按钮事件
        document.getElementById('convertToTime').addEventListener('click', () => {
            this.convertTimestampToTime();
        });

        document.getElementById('convertToTimestamp').addEventListener('click', () => {
            this.convertTimeToTimestamp();
        });

        document.getElementById('batchConvert').addEventListener('click', () => {
            this.batchConvert();
        });

        // 清空历史记录
        document.getElementById('clearHistory').addEventListener('click', () => {
            this.clearHistory();
        });
    }

    // 更新当前时间戳
    updateCurrentTimestamp() {
        const now = new Date();
        const milliseconds = now.getTime();
        const seconds = Math.floor(milliseconds / 1000);
        const formattedDate = this.formatDate(now, 'YYYY-MM-DD HH:mm:ss');

        document.getElementById('currentMilliseconds').value = milliseconds;
        document.getElementById('currentSeconds').value = seconds;
        document.getElementById('currentDateTime').value = formattedDate;
    }

    // 格式化日期
    formatDate(date, format) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return format
            .replace('YYYY', year)
            .replace('MM', month)
            .replace('DD', day)
            .replace('HH', hours)
            .replace('mm', minutes)
            .replace('ss', seconds);
    }

    // 转换标签页切换
    switchConversionTab(tabName) {
        // 更新标签状态
        document.querySelectorAll('.conversion-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // 更新内容显示
        document.querySelectorAll('.conversion-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');
    }

    // 时间戳转时间
    convertTimestampToTime() {
        const input = document.getElementById('timestampInput').value.trim();
        if (!input) {
            alert('请输入时间戳');
            return;
        }

        try {
            let timestamp = parseInt(input);
            // 判断是秒级还是毫秒级时间戳
            if (timestamp.toString().length === 10) {
                timestamp *= 1000;
            }

            const date = new Date(timestamp);
            const format = document.getElementById('dateFormatSelect').value;
            const formattedDate = this.formatDate(date, format);

            document.getElementById('timeResult').value = formattedDate;
            this.addToHistory(input, formattedDate);
        } catch (error) {
            alert('无效的时间戳格式');
        }
    }

    // 时间转时间戳
    convertTimeToTimestamp() {
        const input = document.getElementById('datetimeInput').value;
        if (!input) {
            alert('请输入日期时间');
            return;
        }

        try {
            const date = new Date(input);
            const milliseconds = date.getTime();
            const seconds = Math.floor(milliseconds / 1000);

            const result = `毫秒级时间戳: ${milliseconds}\n秒级时间戳: ${seconds}`;
            document.getElementById('timestampResult').value = result;
            this.addToHistory(input, result);
        } catch (error) {
            alert('无效的日期时间格式');
        }
    }

    // 批量转换
    batchConvert() {
        const input = document.getElementById('batchInput').value.trim();
        if (!input) {
            alert('请输入批量转换内容');
            return;
        }

        const lines = input.split('\n').filter(line => line.trim());
        const results = [];

        lines.forEach(line => {
            const trimmedLine = line.trim();
            try {
                // 尝试作为时间戳处理
                let timestamp = parseInt(trimmedLine);
                if (!isNaN(timestamp)) {
                    if (timestamp.toString().length === 10) {
                        timestamp *= 1000;
                    }
                    const date = new Date(timestamp);
                    const format = document.getElementById('dateFormatSelect').value;
                    const formattedDate = this.formatDate(date, format);
                    results.push(`${trimmedLine} → ${formattedDate}`);
                } else {
                    // 尝试作为日期时间处理
                    const date = new Date(trimmedLine);
                    if (!isNaN(date.getTime())) {
                        const milliseconds = date.getTime();
                        const seconds = Math.floor(milliseconds / 1000);
                        results.push(`${trimmedLine} → 毫秒级: ${milliseconds}, 秒级: ${seconds}`);
                    } else {
                        results.push(`${trimmedLine} → 无效格式`);
                    }
                }
            } catch (error) {
                results.push(`${trimmedLine} → 转换失败`);
            }
        });

        document.getElementById('batchResult').value = results.join('\n');
    }

    // 复制到剪贴板
    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            alert('复制成功');
        }).catch(err => {
            alert('复制失败: ' + err.message);
        });
    }

    // 添加到历史记录
    addToHistory(input, result) {
        const record = {
            id: Date.now(),
            input,
            result,
            timestamp: new Date().toISOString()
        };

        this.history.unshift(record);
        // 最多保留20条记录
        if (this.history.length > 20) {
            this.history = this.history.slice(0, 20);
        }

        this.saveHistory();
        this.renderHistory();
    }

    // 渲染历史记录
    renderHistory() {
        const historyList = document.getElementById('timestampHistoryList');
        
        if (this.history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">暂无历史记录</div>';
            return;
        }

        historyList.innerHTML = this.history.map(record => `
            <div class="history-item">
                <div class="input">${record.input}</div>
                <div class="result">${record.result}</div>
            </div>
        `).join('');
    }

    // 清除历史记录
    clearHistory() {
        if (confirm('确定要清除所有历史记录吗？')) {
            this.history = [];
            this.saveHistory();
            this.renderHistory();
        }
    }

    // 保存历史记录到本地存储
    saveHistory() {
        localStorage.setItem('timestampHistory', JSON.stringify(this.history));
    }

    // 从本地存储加载历史记录
    loadHistory() {
        const stored = localStorage.getItem('timestampHistory');
        return stored ? JSON.parse(stored) : [];
    }
}

// Markdown编辑器功能
class MarkdownEditor {
    constructor() {
        this.init();
    }

    // 初始化应用
    init() {
        this.bindEvents();
        this.updatePreview(); // 初始渲染预览
    }

    // 绑定事件监听器
    bindEvents() {
        // 编辑区内容变化时更新预览
        document.getElementById('markdownInput').addEventListener('input', () => {
            this.updatePreview();
        });

        // 导出按钮事件
        document.getElementById('exportMd').addEventListener('click', () => {
            this.exportMarkdown();
        });

        document.getElementById('exportHtml').addEventListener('click', () => {
            this.exportHtml();
        });
    }

    // 更新预览
    updatePreview() {
        const markdown = document.getElementById('markdownInput').value;
        const html = this.markdownToHtml(markdown);
        document.getElementById('markdownPreview').innerHTML = html;
    }

    // Markdown转HTML
    markdownToHtml(markdown) {
        // 简单的Markdown解析器
        return markdown
            // 标题
            .replace(/^# (.*$)/gm, '<h1>$1</h1>')
            .replace(/^## (.*$)/gm, '<h2>$1</h2>')
            .replace(/^### (.*$)/gm, '<h3>$1</h3>')
            .replace(/^#### (.*$)/gm, '<h4>$1</h4>')
            .replace(/^##### (.*$)/gm, '<h5>$1</h5>')
            .replace(/^###### (.*$)/gm, '<h6>$1</h6>')
            // 粗体和斜体
            .replace(/\*\*(.*)\*\*/gm, '<strong>$1</strong>')
            .replace(/\*(.*)\*/gm, '<em>$1</em>')
            // 无序列表
            .replace(/^- (.*$)/gm, '<li>$1</li>')
            .replace(/(<li>.*<\/li>)\n*(?=<li>)/gm, '$1')
            .replace(/^(<li>.*<\/li>)$/gm, '<ul>$1</ul>')
            // 有序列表
            .replace(/^\d+\. (.*$)/gm, '<li>$1</li>')
            // 引用
            .replace(/^> (.*$)/gm, '<blockquote>$1</blockquote>')
            // 链接
            .replace(/\[(.*)\]\((.*)\)/gm, '<a href="$2">$1</a>')
            // 代码块
            .replace(/```([\s\S]*?)```/gm, (match, code) => {
                const language = code.match(/^\w+/)?.[0] || '';
                const codeContent = code.replace(/^\w+/, '').trim();
                return `<pre><code class="language-${language}">${this.escapeHtml(codeContent)}</code></pre>`;
            })
            // 行内代码
            .replace(/`(.*?)`/gm, '<code>$1</code>')
            // 表格
            .replace(/\|([^|]+)\|([^|]+)\|\n\|([^|]+)\|([^|]+)\|/gm, (match, th1, th2, td1, td2) => {
                return `<table><thead><tr><th>${th1.trim()}</th><th>${th2.trim()}</th></tr></thead><tbody><tr><td>${td1.trim()}</td><td>${td2.trim()}</td></tr></tbody></table>`;
            })
            // 表格多行
            .replace(/\|([^|]+)\|([^|]+)\|/gm, (match, td1, td2) => {
                if (match.includes('---')) return '';
                return `<tr><td>${td1.trim()}</td><td>${td2.trim()}</td></tr>`;
            })
            // 段落
            .replace(/^(?!<h|<ul|<ol|<blockquote|<pre|<table)(.*$)/gm, '<p>$1</p>')
            // 移除多余的空行
            .replace(/<\/p>\n<p>/gm, '</p><p>');
    }

    // HTML转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 导出Markdown
    exportMarkdown() {
        const markdown = document.getElementById('markdownInput').value;
        this.downloadFile(markdown, 'document.md', 'text/markdown');
    }

    // 导出HTML
    exportHtml() {
        const markdown = document.getElementById('markdownInput').value;
        const html = this.markdownToHtml(markdown);
        const fullHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Markdown导出</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        h1, h2, h3, h4, h5, h6 {
            margin-top: 24px;
            margin-bottom: 16px;
            font-weight: 600;
        }
        h1 {
            font-size: 2em;
            padding-bottom: 0.3em;
            border-bottom: 1px solid #eaecef;
        }
        h2 {
            font-size: 1.5em;
            padding-bottom: 0.3em;
            border-bottom: 1px solid #eaecef;
        }
        pre {
            background-color: #282c34;
            color: #abb2bf;
            padding: 16px;
            border-radius: 3px;
            overflow: auto;
            font-family: SFMono-Regular, Consolas, 'Liberation Mono', Menlo, Courier, monospace;
        }
        code {
            font-family: SFMono-Regular, Consolas, 'Liberation Mono', Menlo, Courier, monospace;
            background-color: rgba(27, 31, 35, 0.05);
            padding: 0.2em 0.4em;
            border-radius: 3px;
        }
        pre code {
            background-color: transparent;
            padding: 0;
        }
        blockquote {
            padding: 0 1em;
            color: #6a737d;
            border-left: 0.25em solid #dfe2e5;
            margin: 0 0 16px 0;
        }
        table {
            border-collapse: collapse;
            width: 100%;
            margin-bottom: 16px;
        }
        table th, table td {
            padding: 6px 13px;
            border: 1px solid #dfe2e5;
        }
        table tr:nth-child(2n) {
            background-color: #f6f8fa;
        }
    </style>
</head>
<body>
${html}
</body>
</html>`;
        this.downloadFile(fullHtml, 'document.html', 'text/html');
    }

    // 下载文件
    downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new CalendarApp();
    new FoodDecider();
    new JsonTool();
    new TimestampTool();
    new MarkdownEditor();
});