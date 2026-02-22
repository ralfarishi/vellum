import { intro, outro, select, text, isCancel, cancel, spinner, confirm } from "@clack/prompts";
import pc from "picocolors";
import { z } from "zod";
import { spawn } from "node:child_process";
import { mkdir, access } from "node:fs/promises";
import { join } from "node:path";
import { format } from "date-fns";

// --- Types & Schemas ---

const BackupModeSchema = z.enum(["all", "data", "schema", "table", "tables"]);
type BackupMode = z.infer<typeof BackupModeSchema>;

const ConfigSchema = z.object({
	dbUrl: z.string().url().startsWith("postgresql://"),
	outputDir: z.string(),
	mode: BackupModeSchema,
	tableName: z.string().optional(),
	tableNames: z.array(z.string()).optional(),
});

type Config = z.infer<typeof ConfigSchema>;

// --- Constants ---

const DEFAULT_BACKUP_DIR = join(import.meta.dir, "backups");

// --- Helper Functions ---

async function ensureDir(path: string) {
	try {
		await access(path);
	} catch {
		await mkdir(path, { recursive: true });
	}
}

function getTimestamp() {
	return format(new Date(), "yyyyMMdd_HHmmss");
}

async function runPgDump(args: string[], outputFile: string): Promise<boolean> {
	return new Promise((resolve) => {
		// We use shell: true to support redirection if needed, but here we'll handle writing to file
		const file = Bun.file(outputFile);
		const writer = file.writer();

		const proc = spawn("pg_dump", args, {
			stdio: ["ignore", "pipe", "pipe"],
		});

		proc.stdout.on("data", (data) => {
			writer.write(data);
		});

		proc.stderr.on("data", (data) => {
			// Intentionally not writing stderr to the backup file
			console.error(pc.red(data.toString()));
		});

		proc.on("close", (code) => {
			writer.end();
			resolve(code === 0);
		});
	});
}

const handleCancel = (value: unknown) => {
	if (isCancel(value)) {
		cancel("Operation cancelled. See ya later, alligator!");
		process.exit(0);
	}
};

// --- Main CLI Logic ---

async function main() {
	intro(
		pc.cyan(`
  ██╗   ██╗███████╗██╗     ██╗     ██╗   ██╗███╗   ███╗
  ██║   ██║██╔════╝██║     ██║     ██║   ██║████╗ ████║
  ██║   ██║█████╗  ██║     ██║     ██║   ██║██╔████╔██║
  ╚██╗ ██╔╝██╔══╝  ██║     ██║     ██║   ██║██║╚██╔╝██║
   ╚████╔╝ ███████╗███████╗███████╗╚██████╔╝██║ ╚═╝ ██║
    ╚═══╝  ╚══════╝╚══════╝╚══════╝ ╚═════╝ ╚═╝     ╚═╝
                                       
    Vellum - Your Data's Eternal Parchment
                    v1.0.0
    `),
	);

	let config: Partial<Config> = {};

	// 1. Choose Mode
	const mode = await select({
		message: "What are we backing up today?",
		options: [
			{ value: "all", label: "Everything! (all)", hint: "Schema + Data" },
			{ value: "data", label: "Only the Data (data)", hint: "Skip the skeleton" },
			{ value: "schema", label: "Only the Schema (schema)", hint: "No meaty data" },
			{ value: "table", label: "A Specific Table (table)" },
			{ value: "tables", label: "A Gang of Tables (tables)" },
		],
	});
	handleCancel(mode);
	config.mode = mode as BackupMode;

	// 2. Mode-specific Inputs
	if (config.mode === "table") {
		const tableName = await text({
			message: "Which table is the lucky one?",
			validate: (value) => (!value || value.length === 0 ? "Table name is required" : undefined),
		});
		handleCancel(tableName);
		config.tableName = tableName as string;
	} else if (config.mode === "tables") {
		const tableNamesInput = await text({
			message: "List your tables (separate with commas)",
			placeholder: "users, posts, orders",
			validate: (value) =>
				!value || value.length === 0 ? "At least one table is required" : undefined,
		});
		handleCancel(tableNamesInput);
		config.tableNames = (tableNamesInput as string)
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
	}

	// 3. Database URL
	const dbUrl = await text({
		message: "Where's the secret sauce? (PostgreSQL URL)",
		placeholder: "postgresql://postgres:password@db.xxxx.supabase.co:5432/postgres",
		validate: (value) => {
			const result = z.string().url().startsWith("postgresql://").safeParse(value);
			if (!result.success) return "Invalid PostgreSQL URL";
			return undefined;
		},
	});
	handleCancel(dbUrl);
	config.dbUrl = dbUrl as string;

	// 4. Output Directory
	const useCurrentDir = await confirm({
		message: "Drop the loot in the current folder?",
		initialValue: false,
	});
	handleCancel(useCurrentDir);

	config.outputDir = useCurrentDir ? join(process.cwd(), "backups") : DEFAULT_BACKUP_DIR;

	// 5. Execution
	const s = spinner();
	s.start(pc.yellow("Gearing up..."));

	await ensureDir(config.outputDir as string);
	const timestamp = getTimestamp();

	let pgDumpArgs: string[] = [];
	let fileName = "";

	switch (config.mode) {
		case "all":
			fileName = `full_${timestamp}.sql`;
			pgDumpArgs = [config.dbUrl!];
			break;
		case "data":
			fileName = `data_${timestamp}.sql`;
			pgDumpArgs = ["--data-only", config.dbUrl!];
			break;
		case "schema":
			fileName = `schema_${timestamp}.sql`;
			pgDumpArgs = ["--schema-only", config.dbUrl!];
			break;
		case "table":
			const safeTableName = config.tableName!.replace(/[\\/:*?"<>|]/g, "_");
			fileName = `table_${safeTableName}_${timestamp}.sql`;
			pgDumpArgs = ["--data-only", `--table="${config.tableName}"`, config.dbUrl!];
			break;
		case "tables":
			fileName = `squad_of_${config.tableNames!.length}_tables_${timestamp}.sql`;
			pgDumpArgs = [
				"--data-only",
				...config.tableNames!.map((t) => `--table="${t}"`),
				config.dbUrl!,
			];
			break;
	}

	const outputPath = join(config.outputDir as string, fileName);
	s.message(pc.cyan(`Extracting to ${fileName}...`));

	const success = await runPgDump(pgDumpArgs, outputPath);

	if (success) {
		s.stop(pc.green("Victory! Backup complete."));
		outro(`Loot location: ${pc.white(outputPath)}`);
	} else {
		s.stop(pc.red("Mission Failed!"));
		outro(pc.yellow("Double-check your connection and credentials."));
		process.exit(1);
	}
}

main().catch((err) => {
	console.error(pc.red("\nAn unexpected error occurred:"));
	console.error(err);
	process.exit(1);
});
