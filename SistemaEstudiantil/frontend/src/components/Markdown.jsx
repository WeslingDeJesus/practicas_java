import { Fragment } from 'react'

/** "| a | b |" -> ["a", "b"] */
const celdas = (linea) => linea.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
const esSeparador = (linea) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(linea)

/**
 * Markdown mínimo y seguro para las respuestas del asistente: párrafos, títulos, listas con viñetas o
 * numeradas, tablas, **negritas**, _cursivas_, `código` y [enlaces](https://...). No interpreta HTML.
 */
export default function Markdown({ texto }) {
  const bloques = []
  let lista = null
  let tabla = null
  for (const linea of String(texto ?? '').split('\n')) {
    // Tablas: filas que empiezan con "|"; la fila de guiones marca la cabecera
    if (/^\s*\|.*\|\s*$/.test(linea)) {
      lista = null
      if (!tabla) {
        tabla = { tipo: 'tabla', cabecera: null, filas: [] }
        bloques.push(tabla)
      }
      if (esSeparador(linea)) {
        if (!tabla.cabecera && tabla.filas.length === 1) tabla.cabecera = tabla.filas.pop()
      } else {
        tabla.filas.push(celdas(linea))
      }
      continue
    }
    tabla = null
    const vineta = /^\s*[-*•]\s+(.*)$/.exec(linea)
    const numerada = /^\s*\d+[.)]\s+(.*)$/.exec(linea)
    if (vineta || numerada) {
      const tipo = vineta ? 'ul' : 'ol'
      if (!lista || lista.tipo !== tipo) {
        lista = { tipo, items: [] }
        bloques.push(lista)
      }
      lista.items.push((vineta ?? numerada)[1])
      continue
    }
    lista = null
    if (linea.trim() === '') {
      bloques.push(null)
    } else if (/^#{1,4}\s+/.test(linea)) {
      bloques.push({ tipo: 'h', texto: linea.replace(/^#{1,4}\s+/, '') })
    } else {
      const ultimo = bloques.at(-1)
      if (ultimo?.tipo === 'p') ultimo.lineas.push(linea)
      else bloques.push({ tipo: 'p', lineas: [linea] })
    }
  }

  return (
    <div className="markdown">
      {bloques.filter(Boolean).map((b, i) => {
        if (b.tipo === 'ul' || b.tipo === 'ol') {
          const Lista = b.tipo
          return <Lista key={i}>{b.items.map((t, j) => <li key={j}><Linea texto={t} /></li>)}</Lista>
        }
        if (b.tipo === 'h') return <p key={i} className="markdown-titulo"><Linea texto={b.texto} /></p>
        if (b.tipo === 'tabla') {
          return (
            <div key={i} className="markdown-tabla">
              <table>
                {b.cabecera && <thead><tr>{b.cabecera.map((c, j) => <th key={j}><Linea texto={c} /></th>)}</tr></thead>}
                <tbody>{b.filas.map((f, j) => <tr key={j}>{f.map((c, k) => <td key={k}><Linea texto={c} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          )
        }
        return (
          <p key={i}>
            {b.lineas.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Linea texto={l} /></Fragment>)}
          </p>
        )
      })}
    </div>
  )
}

const PATRON = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|(?<![\w])_[^_]+_(?![\w]))/g

function Linea({ texto }) {
  const partes = texto.split(PATRON).filter((p) => p !== '' && p !== undefined)
  return partes.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    if (p.startsWith('`') && p.endsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>
    if (p.startsWith('_') && p.endsWith('_') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>
    const enlace = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(p)
    if (enlace) return <a key={i} href={enlace[2]} target="_blank" rel="noopener noreferrer">{enlace[1]}</a>
    return <Fragment key={i}>{p}</Fragment>
  })
}
