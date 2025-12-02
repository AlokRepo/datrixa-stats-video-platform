
document.addEventListener('DOMContentLoaded', () => {
    // --- Application State and Configuration ---
    const App = {
        // DOM References
        els: {
            fileUploadArea: document.getElementById('file-upload-area'),
            fileInput: document.getElementById('file-upload'),
            canvas: document.getElementById('preview-canvas'),
            ctx: document.getElementById('preview-canvas').getContext('2d'),
            exportBtn: document.getElementById('export-video'),
            titleInput: document.getElementById('title-input'),
            colorPicker: document.getElementById('color-picker'),
            speedSlider: document.getElementById('speed-slider'),
            statusText: document.getElementById('status-text'),
            authButton: document.getElementById('auth-button'),
        },

        // Data & Animation State
        data: {
            raw: [],
            keyframes: [],
            topN: 10,
        },

        // Settings
        settings: {
            title: 'My Awesome Bar Chart Race',
            baseColor: '#64c8ff',
            animationSpeed: 3, // seconds per tick
            barThickness: 50,
            font: '16px Inter',
            titleFont: 'bold 32px Inter',
        },

        // Runtime
        animation: {
            frame: 0,
            totalFrames: 0,
            isAnimating: false,
            ticker: 0,
        },

        // --- Initialization ---
        init() {
            this.setupFirebase();
            this.bindEvents();
            this.updateUI();
            this.render(); // Initial render
        },

        // --- Firebase (Placeholder) ---
        setupFirebase() {
            // TODO: Initialize Firebase with your config
            // import firebaseConfig from '../../server/firebaseConfig.js';
            // firebase.initializeApp(firebaseConfig);
            console.log("Firebase placeholder initialized. Authentication and Firestore disabled.");
        },

        // --- Event Binding ---
        bindEvents() {
            this.els.fileUploadArea.addEventListener('click', () => this.els.fileInput.click());
            this.els.fileInput.addEventListener('change', this.handleFileUpload.bind(this));
            this.els.exportBtn.addEventListener('click', this.exportVideo.bind(this));
            
            // Customization controls
            this.els.titleInput.addEventListener('input', (e) => {
                this.settings.title = e.target.value;
                this.render();
            });
            this.els.colorPicker.addEventListener('input', (e) => {
                this.settings.baseColor = e.target.value;
                this.render();
            });
            this.els.speedSlider.addEventListener('input', (e) => {
                this.settings.animationSpeed = e.target.value;
            });
        },

        // --- UI Updates ---
        updateUI(status = 'Ready. Upload a CSV file to begin.') {
            this.els.titleInput.value = this.settings.title;
            this.els.colorPicker.value = this.settings.baseColor;
            this.els.speedSlider.value = this.settings.animationSpeed;
            this.els.statusText.textContent = status;
        },

        // --- Data Processing ---
        handleFileUpload(event) {
            const file = event.target.files[0];
            if (!file || !file.type.match('text/csv')) {
                return this.updateUI('Error: Please upload a valid CSV file.');
            }

            this.updateUI('Parsing CSV data...');
            Papa.parse(file, {
                header: true,
                dynamicTyping: true,
                skipEmptyLines: true,
                complete: (results) => {
                    this.processData(results.data);
                    this.updateUI(`Successfully loaded ${this.data.raw.length} records.`);
                    this.render();
                },
                error: (err) => {
                    this.updateUI(`Error parsing file: ${err.message}`);
                }
            });
        },
        
        processData(data) {
            this.data.raw = data;
            // Expecting columns: name, value, date, category
            const dateSet = new Set(data.map(d => d.date));
            const dates = [...dateSet].sort();
            
            let prevValues = {};
            this.data.keyframes = dates.map(date => {
                let frameData = data.filter(d => d.date === date);
                let allNames = new Set([...Object.keys(prevValues), ...frameData.map(d => d.name)]);

                let interpolated = Array.from(allNames).map(name => {
                    const current = frameData.find(d => d.name === name);
                    const prev = prevValues[name] || { value: 0 };
                    const value = current ? current.value : prev.value;
                    prevValues[name] = current || prev;
                    return { ...prevValues[name], value };
                });

                interpolated.sort((a, b) => b.value - a.value);
                return { date, data: interpolated.slice(0, this.data.topN) };
            });

            this.animation.totalFrames = this.data.keyframes.length;
        },

        // --- Rendering Engine ---
        render() {
            // For now, render the first frame as a static preview
            if (this.data.keyframes.length > 0) {
                this.drawFrame(this.data.keyframes[0].data);
            } else {
                this.drawFrame([]); // Draw empty state
            }
        },

        drawFrame(frameData) {
            const { ctx, canvas } = this.els;
            const { width, height } = canvas;
            ctx.clearRect(0, 0, width, height);

            // Background
            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(0, 0, width, height);
            
            // Title
            ctx.fillStyle = '#e0e0e0';
            ctx.font = this.settings.titleFont;
            ctx.textAlign = 'center';
            ctx.fillText(this.settings.title, width / 2, 50);

            if (!frameData || frameData.length === 0) return;

            // D3 Scales
            const xMax = frameData[0]?.value || 1;
            const xScale = d3.scaleLinear().domain([0, xMax]).range([0, width - 150]);
            const yScale = d3.scaleBand().domain(frameData.map(d => d.name)).range([100, height - 50]).padding(0.2);

            // Draw Bars
            frameData.forEach(d => {
                const barY = yScale(d.name);
                if (barY === undefined) return;

                ctx.fillStyle = this.settings.baseColor;
                ctx.fillRect(80, barY, xScale(d.value), yScale.bandwidth());

                // Labels
                ctx.fillStyle = '#fff';
                ctx.font = this.settings.font;
                ctx.textAlign = 'left';
                ctx.fillText(d.name, 90, barY + yScale.bandwidth() / 2 + 5);

                // Values
                ctx.textAlign = 'right';
                ctx.fillText(Math.round(d.value), 70, barY + yScale.bandwidth() / 2 + 5);
            });
        },

        // --- Video Export ---
        async exportVideo() {
            if (this.data.keyframes.length === 0) {
                return this.updateUI('Error: No data to export.');
            }

            this.updateUI('Exporting video... This may take a moment.');
            this.els.exportBtn.disabled = true;

            const capturedFrames = [];
            const totalFrames = this.animation.totalFrames;

            for (let i = 0; i < totalFrames; i++) {
                this.drawFrame(this.data.keyframes[i].data);
                capturedFrames.push(this.els.canvas.toDataURL('image/png'));
                this.updateUI(`Rendering frame ${i + 1}/${totalFrames}`);
            }

            this.updateUI('Encoding video on server...');
            
            try {
                const response = await fetch('/export', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ frames: capturedFrames, format: 'mp4' }),
                });

                if (!response.ok) {
                    throw new Error(`Server responded with status: ${response.status}`);
                }

                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = `${this.settings.title.replace(/\s+/g, '_')}.mp4`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                this.updateUI('Video export successful!');

            } catch (error) {
                console.error('Export failed:', error);
                this.updateUI(`Export failed: ${error.message}`);
            } finally {
                this.els.exportBtn.disabled = false;
                this.render(); // Restore preview
            }
        },
    };

    // --- Start the application ---
    App.init();
});
