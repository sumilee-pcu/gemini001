let pyodide = null;

document.addEventListener('DOMContentLoaded', async () => {
    const editorElement = document.getElementById('code-editor');
    const runButton = document.getElementById('run-button');
    const consoleOutput = document.getElementById('console-output');
    const languageSelect = document.getElementById('language-select');

    // Initialize CodeMirror
    const editor = CodeMirror.fromTextArea(editorElement, {
        mode: 'javascript', // Default mode
        theme: 'dracula',
        lineNumbers: true,
        autoCloseBrackets: true,
        matchBrackets: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        lineWrapping: true,
    });

    // Example codes for each language
    const examples = {
        javascript: `// Welcome to the Interactive Code Editor!
// Write your JavaScript code here and click 'Run Code'.

console.log("Hello World!");

// Try changing the message or adding more console.log statements!`,
        python: `# Welcome to the Interactive Code Editor!
# Write your Python code here and click 'Run Code'.

print("Hello World!")

# Try changing the message or adding more print statements!`
    };

    // Set initial code
    editor.setValue(examples.javascript);

    // Load Pyodide
    async function initPyodide() {
        if (!pyodide) {
            consoleOutput.textContent = 'Loading Python environment...\n';
            try {
                pyodide = await window.loadPyodide();
                consoleOutput.textContent += 'Python ready!\n\n';
            } catch (error) {
                consoleOutput.textContent += 'Error loading Python: ' + error.message + '\n';
            }
        }
    }

    // Redirect console.log to the custom console output div
    const originalConsoleLog = console.log;
    console.log = (...args) => {
        originalConsoleLog(...args); // Still log to browser console
        consoleOutput.textContent += args.map(arg => {
            if (typeof arg === 'object' && arg !== null) {
                return JSON.stringify(arg, null, 2);
            }
            return String(arg);
        }).join(' ') + '\n';
        consoleOutput.scrollTop = consoleOutput.scrollHeight; // Scroll to bottom
    };

    // Handle language selection change
    languageSelect.addEventListener('change', async (e) => {
        const selectedLanguage = e.target.value;

        // Change editor mode
        editor.setOption('mode', selectedLanguage);

        // Load example code
        editor.setValue(examples[selectedLanguage]);

        // Load Pyodide if Python is selected
        if (selectedLanguage === 'python' && !pyodide) {
            await initPyodide();
        }
    });

    // Execute JavaScript code
    function runJavaScript(code) {
        try {
            // Execute the code. 'eval' is used here for simplicity in a tutorial context.
            // In a production environment, especially with user-provided code,
            // 'eval' should be avoided due to security risks.
            eval(code);
        } catch (error) {
            consoleOutput.textContent += "Error: " + error.message + '\n';
        }
    }

    // Execute Python code
    async function runPython(code) {
        if (!pyodide) {
            await initPyodide();
        }

        try {
            // Redirect Python stdout to our console
            await pyodide.runPythonAsync(`
import sys
from io import StringIO
sys.stdout = StringIO()
`);

            // Run the user's code
            await pyodide.runPythonAsync(code);

            // Get the output
            const output = await pyodide.runPythonAsync('sys.stdout.getvalue()');
            consoleOutput.textContent += output;
        } catch (error) {
            consoleOutput.textContent += "Error: " + error.message + '\n';
        }
    }

    // Handle Run button click
    runButton.addEventListener('click', async () => {
        consoleOutput.textContent = ''; // Clear previous output
        const code = editor.getValue();
        const selectedLanguage = languageSelect.value;

        if (selectedLanguage === 'javascript') {
            runJavaScript(code);
        } else if (selectedLanguage === 'python') {
            await runPython(code);
        }
    });
});
