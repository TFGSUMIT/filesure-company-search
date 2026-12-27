declare module 'papaparse' {
  export interface ParseError {
    type: string
    code: string
    message: string
    row?: number
  }

  export interface ParseConfig {
    header?: boolean
    dynamicTyping?: boolean
    skipEmptyLines?: boolean | 'greedy'
    quoteChar?: string
    escapeChar?: string
  }

  export interface ParseResult<T> {
    data: T[]
    errors: ParseError[]
    meta: {
      delimiter: string
      linebreak: string
      aborted: boolean
      truncated: boolean
      cursor: number
      fields?: string[]
    }
  }

  const Papa: {
    parse<T = Record<string, string>>(input: string, config?: ParseConfig): ParseResult<T>
  }

  export default Papa
}
