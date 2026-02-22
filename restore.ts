import {
	intro,
	outro,
	select,
	text,
	isCancel,
	cancel,
	spinner,
	confirm,
	log,
} from "@clack/prompts";
import pc from "picocolors";
import { z } from "zod";
import { spawn } from "node:child_process";
import { readdir, access } from "node:fs/promises";
import { join } from "node:path";

// --- Constants ---

const CWD_BACKUP_DIR = join(process.cwd(), "backups");

// --- Helper Functions ---

const handleCancel = (value: unknown) => {
	if (isCancel(value)) {
		cancel("Operation cancelled. The scroll remains unopened.");
		process.exit(0);
	}
};

async function getBackupFiles(dir: string) {
	try {
		await access(dir);
		const files = await readdir(dir);
		return files
			.filter((f) => f.endsWith(".sql"))
			.sort()
			.reverse(); // Newest first
	} catch {
		return [];
	}
}

async function runPsql(dbUrl: string, filePath: string): Promise<boolean> {
	return new Promise((resolve) => {
		const proc = spawn("psql", [dbUrl, "-f", filePath], {
			stdio: ["ignore", "inherit", "inherit"], // psql handles its own input/output well
		});

		proc.on("close", (code) => {
			resolve(code === 0);
		});
	});
}

// --- Main CLI Logic ---

async function main() {
	intro(
		pc.magenta(`
  ██╗   ██╗███████╗██╗     ██╗     ██╗   ██╗███╗   ███╗
  ██║   ██║██╔════╝██║     ██║     ██║   ██║████╗ ████║
  ██║   ██║█████╗  ██║     ██║     ██║   ██║██╔████╔██║
  ╚██╗ ██╔╝██╔══╝  ██║     ██║     ██║   ██║██║╚██╔╝██║
   ╚████╔╝ ███████╗███████╗███████╗╚██████╔╝██║ ╚═╝ ██║
    ╚═══╝  ╚══════╝╚══════╝╚══════╝ ╚═════╝ ╚═╝     ╚═╝
                                       
    Vellum - Restoration Ceremony
                v1.0.0
    `),
	);

	// 0. Locate Backups
	// We prioritize the local directory where the command is executed
	let targetDir = CWD_BACKUP_DIR;
	let backupFiles = await getBackupFiles(targetDir);

	if (backupFiles.length === 0) {
		outro(pc.red(`No backup scrolls found in ${pc.white(targetDir)}`));
		process.exit(1);
	}

	log.info(`${pc.cyan(backupFiles.length.toString())} backup data found in ${pc.dim(targetDir)}`);

	// 1. Choose Backup File
	const restoreFile = await select({
		message: "Which scroll shall we transcribe back to the database?",
		options: backupFiles.map((f) => ({ value: f, label: f })),
	});
	handleCancel(restoreFile);

	const fullFilePath = join(targetDir, restoreFile as string);

	// 2. Database URL
	const dbUrl = await text({
		message: "Where is the destination altar? (PostgreSQL URL)",
		placeholder: "postgresql://postgres:password@db.xxxx.supabase.co:5432/postgres",
		validate: (value) => {
			const result = z.string().url().startsWith("postgresql://").safeParse(value);
			if (!result.success) return "Invalid PostgreSQL URL";
			return undefined;
		},
	});
	handleCancel(dbUrl);

	// 3. Warning & Confirmation
	const proceed = await confirm({
		message: pc.red("WARNING: This will overwrite data. Are you sure you wish to proceed?"),
		initialValue: false,
	});
	handleCancel(proceed);

	if (!proceed) {
		cancel("Wisely chosen. The restoration has been halted.");
		process.exit(0);
	}

	// 4. Execution
	const s = spinner();
	s.start(pc.yellow("Commencing the restoration..."));

	const success = await runPsql(dbUrl as string, fullFilePath);

	if (success) {
		s.stop(pc.green("Success! The data has been restored to its former glory."));
		outro(pc.cyan("Restoration complete."));
	} else {
		s.stop(pc.red("Ritual Failed!"));
		outro(pc.yellow("Check your connection, permissions, or the integrity of the scroll."));
		process.exit(1);
	}
}

main().catch((err) => {
	console.error(pc.red("\nAn unexpected disturbance in the aether:"));
	console.error(err);
	process.exit(1);
});
