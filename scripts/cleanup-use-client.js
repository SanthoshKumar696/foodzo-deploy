const fs = require("fs")
const path = require("path")

function getAllFiles(dir, ext = [".ts", ".tsx"]) {
  let results = []
  const files = fs.readdirSync(dir)

  for (const file of files) {
    const filepath = path.join(dir, file)
    const stat = fs.statSync(filepath)

    if (stat.isDirectory() && !["node_modules", ".git", "dist", ".next"].includes(file)) {
      results = results.concat(getAllFiles(filepath, ext))
    } else if (ext.some((e) => file.endsWith(e))) {
      results.push(filepath)
    }
  }

  return results
}

function cleanFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, "utf-8")
    const originalContent = content

    // Remove "use client" directive at the start of file
    content = content.replace(/^["']use client["'];?\s*\n+/m, "")
    content = content.replace(/^["']use server["'];?\s*\n+/m, "")

    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, "utf-8")
      return true
    }
  } catch (err) {
    console.error(`Error: ${filePath}:`, err.message)
  }
  return false
}

const srcDir = path.join(__dirname, "..", "src")
if (!fs.existsSync(srcDir)) {
  console.error("src directory not found")
  process.exit(1)
}

const files = getAllFiles(srcDir)
console.log(`Found ${files.length} TypeScript files`)

let cleaned = 0
files.forEach((file) => {
  if (cleanFile(file)) {
    cleaned++
    console.log(`✓ ${path.relative(srcDir, file)}`)
  }
})

console.log(`\nCleaned ${cleaned} files by removing "use client" directives`)
