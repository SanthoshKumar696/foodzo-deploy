const fs = require("fs")
const path = require("path")

function getAllFiles(dir) {
  let results = []
  const files = fs.readdirSync(dir)

  for (const file of files) {
    const filepath = path.join(dir, file)
    const stat = fs.statSync(filepath)

    if (stat.isDirectory() && !["node_modules", ".git", "dist"].includes(file)) {
      results = results.concat(getAllFiles(filepath))
    } else if (file.endsWith(".ts") || file.endsWith(".tsx")) {
      results.push(filepath)
    }
  }

  return results
}

function cleanFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, "utf-8")
    const originalContent = content

    // Remove "use client" and "use server" directives
    content = content.replace(/^["']use client["'];?\s*\n*/m, "")
    content = content.replace(/^["']use server["'];?\s*\n*/m, "")

    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, "utf-8")
      console.log(`✓ ${filePath}`)
      return true
    }
  } catch (err) {
    console.error(`✗ ${filePath}: ${err.message}`)
  }
  return false
}

const srcDir = path.join(__dirname, "..", "src")
const files = getAllFiles(srcDir)

console.log(`Processing ${files.length} files...\n`)

let cleaned = 0
files.forEach((file) => {
  if (cleanFile(file)) cleaned++
})

console.log(`\n✓ Cleaned ${cleaned} files`)
