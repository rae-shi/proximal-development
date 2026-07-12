// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import { generateExercise, checkAttempt } from "./aiService";

function convertToSnippet(exercise: string): string {
  // Step 1: escape all existing $ signs in the original code
  let escaped = exercise.replace(/\$/g, "\\$");

  // Step 2: now safely insert our tab-stop placeholders
  let counter = 1;
  return escaped.replace(/_{2,}YOUR[\s_]CODE[\s_]HERE_{2,}/gi, () => {
    return `\${${counter++}:YOUR_CODE_HERE}`;
  });
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
  // Use the console to output diagnostic information (console.log) and errors (console.error)
  // This line of code will only be executed once when your extension is activated
  console.log(
    'Congratulations, your extension "proximal-development" is now active!',
  );

  const storeKey = vscode.commands.registerCommand(
    "proximal-development.setApiKey",
    async () => {
      const key = await vscode.window.showInputBox({
        prompt: "Enter your ANTHROPIC_API_KEY",
        password: true,
      });
      if (key) {
        await context.secrets.store("anthropic-api-key", key);
        vscode.window.showInformationMessage("API Key stored successfully!");
      }
    },
  );

  context.subscriptions.push(storeKey);

  // Keep track of current exercise so Submit Answer can access it
  let currentExercise = "";

  const startExercise = vscode.commands.registerCommand(
    "proximal-development.startExercise",
    async () => {
      try {
        // 1. Get the API key
        const apiKey = await context.secrets.get("anthropic-api-key");
        if (!apiKey) {
          vscode.window.showErrorMessage(
            'No API key found. Run "Set Anthropic API Key" first.',
          );
          return;
        }

        // 2. Show loading message
        vscode.window.showInformationMessage("Generating exercise...");

        // 3. Call generateExercise
        currentExercise = await generateExercise(apiKey, "async/await");
        console.log("RAW EXERCISE:\n", currentExercise);

        // 4. Open an empty file first

        const document = await vscode.workspace.openTextDocument({
          language: "typescript",
        });

        const editor = await vscode.window.showTextDocument(document);

        // 5. Convert blanks into snippet tab stops
        // Replace "___YOUR CODE HERE___" with $1, $2, $3 etc.
        const snippetText = convertToSnippet(currentExercise);
        console.log("SNIPPET TEXT:\n", snippetText);

        // 6. Insert as a snippet (this enables Tab navigation!)
        const snippet = new vscode.SnippetString(snippetText);
        await editor.insertSnippet(snippet);
      } catch (error) {
        vscode.window.showErrorMessage(`Error: ${error}`);
      }
    },
  );
  context.subscriptions.push(startExercise);

  const submitAnswer = vscode.commands.registerCommand(
    "proximal-development.submitAnswer",
    async () => {
      try {
        // 1. Get the active editor
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
          vscode.window.showErrorMessage("No active file found.");
          return;
        }

        // 2. Get API key
        const apiKey = await context.secrets.get("anthropic-api-key");
        if (!apiKey) {
          vscode.window.showErrorMessage(
            'No API key found. Run "Set Anthropic API Key" first.',
          );
          return;
        }

        // 3. Read what the user typed
        const userAnswer = editor.document.getText();

        // 4. Check if there's an active exercise
        if (!currentExercise) {
          vscode.window.showErrorMessage(
            'No active exercise. Run "Start Exercise" first.',
          );
          return;
        }

        // 5. Show loading
        vscode.window.showInformationMessage("Checking your answer...");

        // 6. Call checkAttempt
        const feedback = await checkAttempt(
          apiKey,
          currentExercise,
          userAnswer,
        );

        // 7. Show feedback
        vscode.window.showInformationMessage(feedback);
      } catch (error) {
        vscode.window.showErrorMessage(`Error: ${error}`);
      }
    },
  );
  context.subscriptions.push(submitAnswer);
}

// This method is called when your extension is deactivated
export function deactivate() {}
