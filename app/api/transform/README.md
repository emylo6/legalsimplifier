# app/api/transform

API route that receives parsed source text plus persona/jurisdiction selection, builds the prompt via `lib/personas`, calls the LLM via `lib/llm`, and returns the structured output schema from business-specification.md §9.
