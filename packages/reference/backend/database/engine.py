from skelett.database import connect

from config import env

engine = connect(env.DATABASE_URL, pooled=env.DATABASE_POOLED)
