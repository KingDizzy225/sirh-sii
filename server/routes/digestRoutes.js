const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const requireRole = require('../middleware/roleMiddleware');

/**
 * GET /api/digest/executive
 * Synthèse exécutive temps réel (PostgreSQL/Prisma) pour la Direction Générale & DRH :
 * effectifs, répartition par département, congés en attente, masse salariale et alertes.
 */
router.get('/executive', requireRole(['ADMIN', 'Administrator', 'HR']), async (req, res) => {
    try {
        const [
            totalEmployees,
            activeEmployees,
            onLeaveEmployees,
            byDepartmentRaw,
            pendingLeaves,
            latestPayrolls
        ] = await Promise.all([
            prisma.employee.count(),
            prisma.employee.count({ where: { status: { in: ['ACTIVE', 'Actif', 'ACTIF'] } } }),
            prisma.employee.count({ where: { status: { in: ['ON_LEAVE', 'En congé', 'EN_CONGE'] } } }),
            prisma.employee.groupBy({
                by: ['department'],
                _count: { id: true },
                orderBy: { _count: { id: 'desc' } }
            }).catch(() => []),
            (prisma.leave
                ? prisma.leave.count({
                    where: { status: { in: ['PENDING', 'PENDING_HR', 'En attente', 'EN_ATTENTE'] } }
                  })
                : Promise.resolve(0)
            ).catch(() => 0),
            prisma.payroll.findMany({
                take: 250,
                orderBy: { createdAt: 'desc' },
                select: { period: true, netSalary: true, grossSalary: true }
            }).catch(() => [])
        ]);

        const latestPeriod = latestPayrolls[0]?.period || null;
        const periodPayrolls = latestPeriod
            ? latestPayrolls.filter((p) => p.period === latestPeriod)
            : [];
        const totalNet = periodPayrolls.reduce((sum, p) => sum + (Number(p.netSalary) || 0), 0);
        const totalGross = periodPayrolls.reduce((sum, p) => sum + (Number(p.grossSalary) || 0), 0);

        const presenceRate = totalEmployees > 0
            ? Number(((activeEmployees / totalEmployees) * 100).toFixed(1))
            : 100;

        res.json({
            generatedAt: new Date().toISOString(),
            company: "SII Côte d'Ivoire",
            headcount: {
                total: totalEmployees,
                active: activeEmployees,
                onLeave: onLeaveEmployees,
                presenceRate
            },
            departments: byDepartmentRaw.slice(0, 8).map((d) => ({
                name: d.department || 'Non assigné',
                count: d._count.id
            })),
            approvals: {
                pendingLeaves
            },
            payroll: {
                latestPeriod,
                payslipsCount: periodPayrolls.length,
                totalGross: Math.round(totalGross),
                totalNet: Math.round(totalNet)
            }
        });
    } catch (error) {
        console.error('[DIGEST] Erreur génération synthèse DG :', error.message);
        res.status(500).json({ error: 'Impossible de générer la synthèse exécutive.' });
    }
});

module.exports = router;
