// State Variables
let currentQuestionIndex = 0;
let score = 0;
let selectedOptionIndex = null;
let quizQuestions = [];
let userAnswers = []; // Store the user's selected index for each question

// DOM Elements
const screens = {
    start: document.getElementById('start-screen'),
    quiz: document.getElementById('quiz-screen'),
    results: document.getElementById('results-screen')
};

const controls = {
    startBtn: document.getElementById('start-btn'),
    nextBtn: document.getElementById('next-btn'),
    endEarlyBtn: document.getElementById('end-early-btn'),
    restartBtn: document.getElementById('restart-btn')
};

const ui = {
    questionCounter: document.getElementById('question-counter'),
    progressBar: document.getElementById('progress-bar'),
    questionText: document.getElementById('question-text'),
    optionsContainer: document.getElementById('options-container'),
    scoreText: document.getElementById('score-text'),
    totalText: document.getElementById('total-text'),
    scoreMessage: document.getElementById('score-message'),
    reviewContainer: document.getElementById('review-container'),
    noErrors: document.getElementById('no-errors')
};

// Initialization
function init() {
    controls.startBtn.addEventListener('click', startQuiz);
    controls.nextBtn.addEventListener('click', handleNext);
    controls.endEarlyBtn.addEventListener('click', showResults);
    controls.restartBtn.addEventListener('click', resetQuiz);
}

// Utility: Shuffle Array
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// Navigation
function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });
    screens[screenName].classList.add('active');
}

// Quiz Flow
function startQuiz() {
    const selectedTopics = Array.from(document.querySelectorAll('.topic-cb:checked')).map(cb => parseInt(cb.value));
    
    if (selectedTopics.length === 0) {
        alert("Please select at least one file to start.");
        return;
    }
    
    const ranges = [
        [0, 30],  // 0: Ethics 1 (Intro, Privacy)
        [30, 45], // 1: Ethics 2 (Security)
        [45, 60], // 2: Ethics 3 (IP)
        [60, 75], // 3: Ethics 4 (Algorithmic bias)
        [75, 90], // 4: Ethics 5 (AI)
        [90, 100] // 5: Ethics 6 (Social)
    ];
    
    let filteredQuestions = [];
    selectedTopics.forEach(topicIndex => {
        const [start, end] = ranges[topicIndex];
        filteredQuestions.push(...window.questionsData.slice(start, end));
    });

    // We shuffle questions explicitly here, satisfying the user's request
    quizQuestions = shuffleArray(filteredQuestions);
    
    currentQuestionIndex = 0;
    score = 0;
    userAnswers = new Array(quizQuestions.length).fill(null);
    
    showScreen('quiz');
    loadQuestion();
}

function loadQuestion() {
    const currentQ = quizQuestions[currentQuestionIndex];
    selectedOptionIndex = null;
    
    // Update UI
    ui.questionCounter.textContent = `Question ${currentQuestionIndex + 1} / ${quizQuestions.length}`;
    ui.progressBar.style.width = `${((currentQuestionIndex) / quizQuestions.length) * 100}%`;
    ui.questionText.textContent = currentQ.question;
    
    // Disable next button initially
    controls.nextBtn.disabled = true;
    controls.nextBtn.innerHTML = 'Next Question <i class="fa-solid fa-chevron-right"></i>';
    if (currentQuestionIndex === quizQuestions.length - 1) {
        controls.nextBtn.innerHTML = 'Finish Quiz <i class="fa-solid fa-flag-checkered"></i>';
    }

    // Render options
    ui.optionsContainer.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    
    currentQ.options.forEach((optionText, index) => {
        const optionEl = document.createElement('div');
        optionEl.className = 'option fade-in';
        optionEl.style.animationDelay = `${index * 0.1}s`;
        
        optionEl.innerHTML = `
            <div class="option-letter">${letters[index]}</div>
            <div class="option-text">${optionText}</div>
        `;
        
        optionEl.addEventListener('click', () => selectOption(index, optionEl));
        ui.optionsContainer.appendChild(optionEl);
    });
}

function selectOption(index, optionEl) {
    selectedOptionIndex = index;
    userAnswers[currentQuestionIndex] = index;
    
    // Update visual selection state
    const allOptions = ui.optionsContainer.querySelectorAll('.option');
    allOptions.forEach(opt => opt.classList.remove('selected'));
    optionEl.classList.add('selected');
    
    controls.nextBtn.disabled = false;
}

function handleNext() {
    // Process current answer
    const currentQ = quizQuestions[currentQuestionIndex];
    if (selectedOptionIndex === currentQ.correctIndex) {
        score++;
    }
    
    if (currentQuestionIndex < quizQuestions.length - 1) {
        currentQuestionIndex++;
        loadQuestion();
    } else {
        showResults();
    }
}

// Results and Review
function showResults() {
    // If ending early without selecting current question answer, record it as null/incorrect
    if (selectedOptionIndex !== null && currentQuestionIndex < quizQuestions.length) {
        if (selectedOptionIndex === quizQuestions[currentQuestionIndex].correctIndex) {
            // Already added to score in handleNext if they clicked next, 
            // but if they click end early right after selecting, let's just make sure we don't double count.
            // Actually, handleNext adds to score. If endEarlyBtn is clicked, it bypasses handleNext.
            // Let's explicitly calculate score on showResults
        }
    }
    
    // Recalculate score from userAnswers to be safe
    score = 0;
    userAnswers.forEach((ans, idx) => {
        if (ans !== null && ans === quizQuestions[idx].correctIndex) {
            score++;
        }
    });

    const totalQuestions = quizQuestions.length;
    ui.progressBar.style.width = '100%';
    ui.scoreText.textContent = score;
    ui.totalText.textContent = totalQuestions;
    
    const percentage = (score / totalQuestions) * 100;
    if (percentage >= 90) ui.scoreMessage.textContent = 'Outstanding! You are an Ethics Master!';
    else if (percentage >= 70) ui.scoreMessage.textContent = 'Great job! You have a solid understanding.';
    else if (percentage >= 50) ui.scoreMessage.textContent = 'Good effort! A bit of review might help.';
    else ui.scoreMessage.textContent = 'Keep learning! Ethics can be tricky.';

    buildReviewList();
    showScreen('results');
}

function buildReviewList() {
    // Clear previous review items
    const existingItems = ui.reviewContainer.querySelectorAll('.review-item');
    existingItems.forEach(item => item.remove());
    
    ui.noErrors.style.display = 'none';
    
    let hasErrors = false;
    
    quizQuestions.forEach((q, idx) => {
        const userAnswerIndex = userAnswers[idx];
        if (userAnswerIndex !== q.correctIndex) {
            hasErrors = true;
            
            const reviewEl = document.createElement('div');
            reviewEl.className = 'review-item';
            
            let givenAnswerText = userAnswerIndex === null ? "No answer selected" : q.options[userAnswerIndex];
            
            reviewEl.innerHTML = `
                <div class="review-question">Q${idx + 1}: ${q.question}</div>
                <div class="review-answer">
                    <div class="wrong-answer">
                        <i class="fa-solid fa-xmark"></i> 
                        <span><strong>Your answer:</strong> ${givenAnswerText}</span>
                    </div>
                    <div class="correct-answer">
                        <i class="fa-solid fa-check"></i> 
                        <span><strong>Correct answer:</strong> ${q.options[q.correctIndex]}</span>
                    </div>
                </div>
            `;
            ui.reviewContainer.appendChild(reviewEl);
        }
    });
    
    if (!hasErrors) {
        ui.noErrors.style.display = 'block';
    }
}

function resetQuiz() {
    showScreen('start');
}

// Start app
document.addEventListener('DOMContentLoaded', init);
