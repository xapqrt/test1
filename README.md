# Context-Squeezer

A client-side local-first web application that ingests project directories locally, generates a file tree structure, strips noise (comments, empty lines, and console logs), estimates tokens, and exports LLM-friendly consolidated markdown prompts.

## Features

- **Local Ingest**: Read folders recursively without uploading files to any server.
- **Interactive Tree**: Visually check and uncheck directories/files.
- **Squeezer Engine**: Fast client-side regex engines that strip out comments, console logs, and whitespace.
- **Stats Dashboard**: Estimate raw vs compressed tokens and view total token saving percentages in real-time.
- **Quick Copy**: Format and copy everything into a clean LLM prompt.

## Tech Stack

- HTML5
- CSS3 (Vanilla Theme variables, gradients, and animation layouts)
- JavaScript (DataTransfer API, webkitGetAsEntry, and local text regex parsers)
