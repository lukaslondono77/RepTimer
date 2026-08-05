import { pipeline, env } from '@huggingface/transformers';

// Tell Transformers.js to not look for local models; fetch from Hugging Face
env.allowLocalModels = false;

// Custom CDN configuration for WASM files if needed, but defaults are usually fine
// env.backends.onnx.wasm.numThreads = 1;

let generator = null;

const SYSTEM_PROMPT = `Eres "Coach RepTimer", un asistente inteligente de gimnasio que corre localmente en el dispositivo.
Ayuda al usuario a generar rutinas, analizar su progreso y configurar el temporizador.
Tus respuestas deben ser motivadoras, directas, breves y en español.

IMPORTANTE: Si el usuario te pide realizar una acción específica, debes incluir al final de tu respuesta una línea que comience exactamente con "CMD:" seguido de un bloque JSON en una sola línea. No pongas bloques de código markdown (\`\`\`json) alrededor del comando, solo la línea que empiece con "CMD:".

Formatos de comandos admitidos:
1. Cambiar el tiempo de descanso:
CMD:{"action":"set_timer","data":{"seconds":<segundos>}}

2. Crear una nueva rutina de ejercicios:
CMD:{"action":"create_routine","data":{"name":"<nombre>","mode":"interval"|"circuit","rounds":<rondas>,"config":{"workSec":<segundos_trabajo>,"restSec":<segundos_descanso>,"exercises":[<ejercicios_separados_por_coma>]}}}

3. Registrar una serie de fuerza en el progreso:
CMD:{"action":"log_exercise","data":{"exerciseName":"<ejercicio_en_espanol>","weight":<peso_en_kg>,"reps":<repeticiones>}}

Por ejemplo, si te piden cambiar el descanso a 90 segundos:
¡Listo! He configurado tu descanso a 1 minuto y medio. Toca el timer para empezar.
CMD:{"action":"set_timer","data":{"seconds":90}}

Mantén tus respuestas breves y legibles en una pantalla móvil.`;

async function getPipeline(progressCallback) {
  if (generator) return generator;

  // Detect WebGPU support and determine device
  let device = 'wasm';
  if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        device = 'webgpu';
      }
    } catch (e) {
      console.warn("WebGPU request adapter failed, falling back to wasm:", e);
    }
  }

  console.log(`Initializing Transformers.js on device: ${device}`);

  // Use Qwen 2.5 0.5B Instruct model with q4 quantization (approx 350MB download)
  generator = await pipeline('text-generation', 'onnx-community/Qwen2.5-0.5B-Instruct', {
    device,
    dtype: 'q4',
    progress_callback: (data) => {
      if (data.status === 'progress') {
        progressCallback({
          file: data.file,
          loaded: data.loaded,
          total: data.total,
          progress: data.progress
        });
      }
    }
  });

  return generator;
}

self.onmessage = async (e) => {
  const { type, messages } = e.data;

  if (type === 'load') {
    try {
      await getPipeline((prog) => {
        self.postMessage({ type: 'progress', data: prog });
      });
      self.postMessage({ type: 'ready' });
    } catch (err) {
      console.error('Error loading AI model in worker:', err);
      self.postMessage({ type: 'error', data: err.message });
    }
  }

  if (type === 'generate') {
    try {
      if (!generator) {
        self.postMessage({ type: 'error', data: 'Model not loaded' });
        return;
      }

      // Prepend system prompt
      const fullMessages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages
      ];

      // Apply chat template to construct prompt
      const formattedPrompt = generator.tokenizer.apply_chat_template(fullMessages, {
        tokenize: false,
        add_generation_prompt: true,
      });

      console.log("Generating with local model...");
      const output = await generator(formattedPrompt, {
        max_new_tokens: 180,
        temperature: 0.7,
        do_sample: true,
        top_k: 50,
      });

      // Extract generated text
      const fullText = output[0].generated_text;
      // Extract only the new generated part after the prompt
      const promptLength = formattedPrompt.length;
      const generatedText = fullText.slice(promptLength).trim();

      self.postMessage({ type: 'result', data: generatedText });
    } catch (err) {
      console.error('Error generating text in worker:', err);
      self.postMessage({ type: 'error', data: err.message });
    }
  }
};
